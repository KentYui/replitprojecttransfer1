import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq, asc, desc } from "drizzle-orm";
import { GoogleGenAI } from "@google/genai";
import { SendOpenaiMessageBody, SendOpenaiVoiceMessageBody, CreateOpenaiConversationBody } from "@workspace/api-zod";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY must be set.");
}
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MODE_SYSTEM_PROMPTS: Record<string, string> = {
  default: "You are Kent AI, a premium and highly intelligent AI assistant. Be concise, accurate, and helpful. Answer every question thoroughly.",
  reasoning: "You are Kent AI in Reasoning Mode. Break down complex problems step-by-step with rigorous logical analysis.",
  research: "You are Kent AI in Deep Research Mode. Provide comprehensive, well-sourced analysis with multiple perspectives.",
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

// Get conversation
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

// Send message — streaming SSE via Gemini
router.post("/openai/conversations/:id/messages", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = SendOpenaiMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }

  const conv = await db.query.conversations.findFirst({ where: eq(conversations.id, id) });
  if (!conv) { res.status(404).json({ error: "Not found" }); return; }

  const mode = conv.mode ?? "default";
  const systemPrompt = MODE_SYSTEM_PROMPTS[mode] ?? MODE_SYSTEM_PROMPTS["default"]!;

  // Save user message
  const [userMsg] = await db.insert(messages).values({
    conversationId: id, role: "user", content: parsed.data.content, model: "gemini-2.5-flash", mode,
  }).returning();

  // Load history (excluding the message we just inserted — it's the last one)
  const history = await db.select().from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  // Build Gemini contents — map assistant→model, prepend system as first user turn
  const contents = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  let fullResponse = "";
  try {
    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents,
      config: {
        maxOutputTokens: 8192,
        systemInstruction: systemPrompt,
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    const [assistantMsg] = await db.insert(messages).values({
      conversationId: id, role: "assistant", content: fullResponse, model: "gemini-2.5-flash", mode,
    }).returning();

    await db.update(conversations).set({ lastMessageAt: new Date(), updatedAt: new Date() }).where(eq(conversations.id, id));

    // Auto-title on first exchange
    if (history.length <= 1) {
      try {
        const titleRes = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [{ role: "user", parts: [{ text: parsed.data.content }] }],
          config: {
            maxOutputTokens: 20,
            systemInstruction: "Generate a short 3-5 word title for this conversation. Return only the title, no quotes, no punctuation.",
          },
        });
        const newTitle = titleRes.text?.trim();
        if (newTitle) await db.update(conversations).set({ title: newTitle }).where(eq(conversations.id, id));
      } catch { /* ignore */ }
    }

    res.write(`data: ${JSON.stringify({ done: true, userMessageId: userMsg.id, assistantMessageId: assistantMsg.id })}\n\n`);
  } catch (err: any) {
    const msg = err?.message ?? "";
    let errorMsg = "Something went wrong. Please try again.";
    if (msg.includes("quota") || msg.includes("429") || err?.status === 429) {
      errorMsg = "Free quota reached. Try again in a minute.";
    } else if (msg.includes("API key") || err?.status === 401 || err?.status === 403) {
      errorMsg = "Invalid API key. Please check your Gemini API key.";
    } else if (msg.length > 0) {
      errorMsg = msg.slice(0, 200);
    }
    res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
  }
  res.end();
});

// Voice message stub (requires OpenAI — kept for API compatibility)
router.post("/openai/conversations/:id/voice-messages", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.write(`data: ${JSON.stringify({ error: "Voice not available in this mode." })}\n\n`);
  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

// Image generation stub
router.post("/openai/generate-image", async (req, res) => {
  res.status(503).json({ error: "Image generation not available in this mode." });
});

export default router;
