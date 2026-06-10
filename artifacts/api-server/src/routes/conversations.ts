import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq, desc, ilike, count, sql } from "drizzle-orm";
import {
  ListConversationsQueryParams,
  CreateConversationBody,
  UpdateConversationParams,
  UpdateConversationBody,
  DeleteConversationParams,
  GetConversationParams,
  TogglePinConversationParams,
} from "@workspace/api-zod";

const router = Router();

// List conversations
router.get("/conversations", async (req, res) => {
  const parsed = ListConversationsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { search, folderId, pinned } = parsed.data;

  const rows = await db
    .select({
      id: conversations.id,
      title: conversations.title,
      model: conversations.model,
      mode: conversations.mode,
      pinned: conversations.pinned,
      folderId: conversations.folderId,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      messageCount: count(messages.id),
    })
    .from(conversations)
    .leftJoin(messages, eq(messages.conversationId, conversations.id))
    .where(
      sql`(${search ? ilike(conversations.title, `%${search}%`) : sql`true`})
          AND (${folderId !== undefined ? eq(conversations.folderId, folderId as number) : sql`true`})
          AND (${pinned !== undefined ? eq(conversations.pinned, pinned) : sql`true`})`
    )
    .groupBy(conversations.id)
    .orderBy(desc(conversations.updatedAt));

  res.json(
    rows.map((r) => ({
      ...r,
      lastMessageAt: r.lastMessageAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }))
  );
});

// Create conversation
router.post("/conversations", async (req, res) => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [conv] = await db
    .insert(conversations)
    .values({
      title: parsed.data.title,
      model: parsed.data.model ?? "gpt-4o",
      mode: parsed.data.mode ?? "default",
      folderId: parsed.data.folderId ?? null,
    })
    .returning();

  const msgCount = await db
    .select({ count: count() })
    .from(messages)
    .where(eq(messages.conversationId, conv.id));

  res.status(201).json({
    ...conv,
    messageCount: msgCount[0]?.count ?? 0,
    lastMessageAt: conv.lastMessageAt?.toISOString() ?? null,
    createdAt: conv.createdAt.toISOString(),
    updatedAt: conv.updatedAt.toISOString(),
  });
});

// Get conversation
router.get("/conversations/:id", async (req, res) => {
  const parsed = GetConversationParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const rows = await db
    .select({
      id: conversations.id,
      title: conversations.title,
      model: conversations.model,
      mode: conversations.mode,
      pinned: conversations.pinned,
      folderId: conversations.folderId,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      messageCount: count(messages.id),
    })
    .from(conversations)
    .leftJoin(messages, eq(messages.conversationId, conversations.id))
    .where(eq(conversations.id, parsed.data.id))
    .groupBy(conversations.id);

  if (!rows[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const r = rows[0];
  res.json({
    ...r,
    lastMessageAt: r.lastMessageAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  });
});

// Update conversation
router.patch("/conversations/:id", async (req, res) => {
  const parsedParams = UpdateConversationParams.safeParse(req.params);
  const parsedBody = UpdateConversationBody.safeParse(req.body);
  if (!parsedParams.success || !parsedBody.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [updated] = await db
    .update(conversations)
    .set({
      ...parsedBody.data,
      updatedAt: new Date(),
    })
    .where(eq(conversations.id, parsedParams.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const msgCount = await db
    .select({ count: count() })
    .from(messages)
    .where(eq(messages.conversationId, updated.id));

  res.json({
    ...updated,
    messageCount: msgCount[0]?.count ?? 0,
    lastMessageAt: updated.lastMessageAt?.toISOString() ?? null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
});

// Delete conversation
router.delete("/conversations/:id", async (req, res) => {
  const parsed = DeleteConversationParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db.delete(conversations).where(eq(conversations.id, parsed.data.id));
  res.status(204).send();
});

// Toggle pin
router.patch("/conversations/:id/pin", async (req, res) => {
  const parsed = TogglePinConversationParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const existing = await db.query.conversations.findFirst({
    where: eq(conversations.id, parsed.data.id),
  });
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const [updated] = await db
    .update(conversations)
    .set({ pinned: !existing.pinned, updatedAt: new Date() })
    .where(eq(conversations.id, parsed.data.id))
    .returning();

  const msgCount = await db
    .select({ count: count() })
    .from(messages)
    .where(eq(messages.conversationId, updated.id));

  res.json({
    ...updated,
    messageCount: msgCount[0]?.count ?? 0,
    lastMessageAt: updated.lastMessageAt?.toISOString() ?? null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
});

export default router;
