import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages, folders } from "@workspace/db";
import { count, sql, desc } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (_req, res) => {
  const [convCount] = await db.select({ count: count() }).from(conversations);
  const [msgCount] = await db.select({ count: count() }).from(messages);
  const [folderCount] = await db.select({ count: count() }).from(folders);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const [weekMsgs] = await db
    .select({ count: count() })
    .from(messages)
    .where(sql`${messages.createdAt} >= ${weekAgo}`);

  // Most used model
  const modelRows = await db
    .select({ model: messages.model, cnt: count() })
    .from(messages)
    .groupBy(messages.model)
    .orderBy(desc(count()))
    .limit(1);

  // Most used mode
  const modeRows = await db
    .select({ mode: messages.mode, cnt: count() })
    .from(messages)
    .groupBy(messages.mode)
    .orderBy(desc(count()))
    .limit(1);

  res.json({
    totalConversations: convCount?.count ?? 0,
    totalMessages: msgCount?.count ?? 0,
    totalFolders: folderCount?.count ?? 0,
    messagesThisWeek: weekMsgs?.count ?? 0,
    mostUsedModel: modelRows[0]?.model ?? "gpt-4o",
    mostUsedMode: modeRows[0]?.mode ?? "default",
  });
});

router.get("/dashboard/recent", async (_req, res) => {
  // Get last 10 conversations that have messages, with their latest message
  const rows = await db
    .select({
      id: conversations.id,
      title: conversations.title,
      model: conversations.model,
      mode: conversations.mode,
      lastMessage: messages.content,
      lastMessageAt: messages.createdAt,
    })
    .from(conversations)
    .innerJoin(messages, sql`${messages.id} = (
      SELECT id FROM messages 
      WHERE conversation_id = ${conversations.id}
      ORDER BY created_at DESC 
      LIMIT 1
    )`)
    .orderBy(desc(messages.createdAt))
    .limit(10);

  res.json(
    rows.map((r) => ({
      ...r,
      lastMessageAt: r.lastMessageAt.toISOString(),
    }))
  );
});

export default router;
