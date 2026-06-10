import { Router } from "express";
import { db } from "@workspace/db";
import { savedPrompts } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateSavedPromptBody, DeleteSavedPromptParams } from "@workspace/api-zod";

const router = Router();

router.get("/prompts", async (_req, res) => {
  const all = await db.select().from(savedPrompts);
  res.json(all.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })));
});

router.post("/prompts", async (req, res) => {
  const parsed = CreateSavedPromptBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [prompt] = await db
    .insert(savedPrompts)
    .values({
      title: parsed.data.title,
      content: parsed.data.content,
      category: parsed.data.category ?? "General",
    })
    .returning();
  res.status(201).json({ ...prompt, createdAt: prompt.createdAt.toISOString() });
});

router.delete("/prompts/:id", async (req, res) => {
  const parsed = DeleteSavedPromptParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db.delete(savedPrompts).where(eq(savedPrompts.id, parsed.data.id));
  res.status(204).send();
});

export default router;
