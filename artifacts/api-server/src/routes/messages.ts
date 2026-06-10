import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import {
  ListMessagesParams,
  CreateMessageParams,
  CreateMessageBody,
  ReactToMessageParams,
  ReactToMessageBody,
} from "@workspace/api-zod";

const router = Router();

// List messages in a conversation
router.get("/conversations/:id/messages", async (req, res) => {
  const parsed = ListMessagesParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, parsed.data.id))
    .orderBy(asc(messages.createdAt));

  res.json(
    msgs.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

// Create message (non-streaming fallback — real streaming is in openai routes)
router.post("/conversations/:id/messages", async (req, res) => {
  const parsedParams = CreateMessageParams.safeParse(req.params);
  const parsedBody = CreateMessageBody.safeParse(req.body);
  if (!parsedParams.success || !parsedBody.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const conv = await db.query.conversations.findFirst({
    where: eq(conversations.id, parsedParams.data.id),
  });
  if (!conv) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const model = parsedBody.data.model ?? conv.model ?? "gpt-4o";
  const mode = parsedBody.data.mode ?? conv.mode ?? "default";

  const [userMsg] = await db
    .insert(messages)
    .values({
      conversationId: parsedParams.data.id,
      role: "user",
      content: parsedBody.data.content,
      model,
      mode,
    })
    .returning();

  // Simple non-streaming AI response placeholder
  const [assistantMsg] = await db
    .insert(messages)
    .values({
      conversationId: parsedParams.data.id,
      role: "assistant",
      content: "Use the /api/openai/conversations/:id/messages endpoint for real AI responses.",
      model,
      mode,
    })
    .returning();

  await db
    .update(conversations)
    .set({ lastMessageAt: new Date(), updatedAt: new Date() })
    .where(eq(conversations.id, parsedParams.data.id));

  res.status(201).json({
    userMessage: { ...userMsg, createdAt: userMsg.createdAt.toISOString() },
    assistantMessage: { ...assistantMsg, createdAt: assistantMsg.createdAt.toISOString() },
  });
});

// React to message
router.patch("/messages/:id/reaction", async (req, res) => {
  const parsedParams = ReactToMessageParams.safeParse(req.params);
  const parsedBody = ReactToMessageBody.safeParse(req.body);
  if (!parsedParams.success || !parsedBody.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [updated] = await db
    .update(messages)
    .set({ reaction: parsedBody.data.reaction })
    .where(eq(messages.id, parsedParams.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
});

export default router;
