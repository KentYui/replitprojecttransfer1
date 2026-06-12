import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq, asc, desc } from "drizzle-orm";
import { openai } from "../lib/openai-client";
import type OpenAI from "openai";
import { SendOpenaiMessageBody, SendOpenaiVoiceMessageBody, CreateOpenaiConversationBody } from "@workspace/api-zod";

const MODE_SYSTEM_PROMPTS: Record<string, string> = {
  default: "You are Kent AI, a premium and highly intelligent AI assistant. Be concise, accurate, and helpful.",
  reasoning: "You are Kent AI in Reasoning Mode. Break down complex problems step-by-step with rigorous logical analysis.",
  research: "You are Kent AI in Deep Research Mode. Provide comprehensive, well-sourced analysis with citations and multiple perspectives.",
  coding: "You are Kent AI in Coding Mode. Write clean, efficient, well-commented code. Explain your implementation choices. Use markdown code blocks with language tags.",
  study: "You are Kent AI in Study Mode. Act as a patient tutor. Break concepts down clearly, use examples, and check for understanding.",
  creative: "You are Kent AI in Creative Writing Mode. Be imaginative, evocative, and original. Embrace metaphor, narrative, and poetic language.",
  business: "You are Kent AI in Business Mode. Provide strategic, data-driven insights with executive-level clarity and actionable recommendations.",
};

const router = Router();

// List conversations
router.get("/openai/conversations", async (_req, res) => {
  const convs = await db
    .select()
    .from(conversations)
    .orderBy(desc(conversations.updatedAt))
    .limit(50);
  res.json(convs.map((c) => ({ id: c.id, title: c.title, createdAt: c.createdAt.toISOString() })));
});

// Create conversation
router.post("/openai/conversations", async (req, res) => {
  const parsed = CreateOpenaiConversationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }
  const [conv] = await db.insert(conversations).values({ title: parsed.data.title }).returning();
  res.status(201).json({ id: conv.id, title: conv.title, createdAt: conv.createdAt.toISOString() });
});

// Get conversation with messages
router.get("/openai/conversations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const conv = await db.query.conversations.findFirst({ where: eq(conversations.id, id) });
  if (!conv) { res.status(404).json({ error: "Not found" }); return; }
  const msgs = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt));
  res.json({
    id: conv.id, title: conv.title, createdAt: conv.createdAt.toISOString(),
    messages: msgs.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
  });
});

// Delete conversation
router.delete("/openai/conversations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(conversations).where(eq(conversations.id, id));
  res.status(204).send();
});

// List messages
router.get("/openai/conversations/:id/messages", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const msgs = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt));
  res.json(msgs.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })));
});

// Send message with streaming SSE response
router.post("/openai/conversations/:id/messages", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = SendOpenaiMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const conv = await db.query.conversations.findFirst({ where: eq(conversations.id, id) });
  if (!conv) { res.status(404).json({ error: "Not found" }); return; }

  const model = conv.model ?? "gpt-4o";
  const mode = conv.mode ?? "default";
  const systemPrompt = MODE_SYSTEM_PROMPTS[mode] ?? MODE_SYSTEM_PROMPTS["default"]!;

  // Save user message
  const [userMsg] = await db.insert(messages).values({
    conversationId: id, role: "user", content: parsed.data.content, model, mode,
  }).returning();

  // Load history
  const history = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt));
  const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";
  try {
    const stream = await openai.chat.completions.create({
      model,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    const [assistantMsg] = await db.insert(messages).values({
      conversationId: id, role: "assistant", content: fullResponse, model, mode,
    }).returning();

    await db.update(conversations).set({ lastMessageAt: new Date(), updatedAt: new Date() }).where(eq(conversations.id, id));

    // Auto-title on first exchange
    if (history.length <= 1) {
      try {
        const titleRes = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "Generate a short 3-5 word title for this conversation. Return only the title, no quotes, no punctuation." },
            { role: "user", content: parsed.data.content },
          ],
          stream: false,
        });
        const newTitle = titleRes.choices[0]?.message?.content?.trim();
        if (newTitle) await db.update(conversations).set({ title: newTitle }).where(eq(conversations.id, id));
      } catch { /* ignore */ }
    }

    res.write(`data: ${JSON.stringify({ done: true, userMessageId: userMsg.id, assistantMessageId: assistantMsg.id })}\n\n`);
  } catch (err: any) {
    const status = err?.status ?? err?.statusCode ?? 0;
    let errorMsg = "Something went wrong. Please try again.";
    if (status === 429 || err?.code === "insufficient_quota") {
      errorMsg = "API quota exceeded — please add credits to your OpenAI account at platform.openai.com/settings/billing.";
    } else if (status === 401) {
      errorMsg = "Invalid API key. Please check your OpenAI API key.";
    } else if (err?.message) {
      errorMsg = err.message;
    }
    res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
  }
  res.end();
});

// Voice message (STT → response via text model → TTS)
router.post("/openai/conversations/:id/voice-messages", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = SendOpenaiVoiceMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const conv = await db.query.conversations.findFirst({ where: eq(conversations.id, id) });
  if (!conv) { res.status(404).json({ error: "Not found" }); return; }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const audioBuffer = Buffer.from(parsed.data.audio, "base64");
    const { Readable } = await import("stream");
    const audioFile = new File([audioBuffer], "audio.webm", { type: "audio/webm" });

    // STT
    const transcription = await openai.audio.transcriptions.create({
      model: "whisper-1",
      file: audioFile,
      response_format: "json",
    });
    const userTranscript = transcription.text;

    res.write(`data: ${JSON.stringify({ type: "user_transcript", data: userTranscript })}\n\n`);

    // AI response
    const model = conv.model ?? "gpt-4o";
    const mode = conv.mode ?? "default";
    const systemPrompt = MODE_SYSTEM_PROMPTS[mode] ?? MODE_SYSTEM_PROMPTS["default"]!;

    const history = await db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(asc(messages.createdAt));
    const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
      { role: "user", content: userTranscript },
    ];

    const aiResponse = await openai.chat.completions.create({ model, messages: chatMessages, stream: false });
    const assistantText = aiResponse.choices[0]?.message?.content ?? "";

    res.write(`data: ${JSON.stringify({ type: "transcript", data: assistantText })}\n\n`);

    // TTS
    const speech = await openai.audio.speech.create({ model: "tts-1", voice: "alloy", input: assistantText });
    const speechBuffer = Buffer.from(await speech.arrayBuffer());
    res.write(`data: ${JSON.stringify({ type: "audio", data: speechBuffer.toString("base64") })}\n\n`);

    await db.insert(messages).values([
      { conversationId: id, role: "user", content: userTranscript, model, mode },
      { conversationId: id, role: "assistant", content: assistantText, model, mode },
    ]);
    await db.update(conversations).set({ lastMessageAt: new Date(), updatedAt: new Date() }).where(eq(conversations.id, id));
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: "Voice request failed" })}\n\n`);
  }

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

// Generate image
router.post("/openai/generate-image", async (req, res) => {
  const { prompt, size } = req.body as { prompt?: string; size?: string };
  if (!prompt) { res.status(400).json({ error: "prompt required" }); return; }
  try {
    const response = await openai.images.generate({
      model: "dall-e-3",
      prompt,
      n: 1,
      size: (size as "1024x1024" | "1792x1024" | "1024x1792") ?? "1024x1024",
      response_format: "b64_json",
    });
    res.json({ b64_json: response.data?.[0]?.b64_json ?? "" });
  } catch (err) {
    res.status(500).json({ error: "Image generation failed" });
  }
});

export default router;
