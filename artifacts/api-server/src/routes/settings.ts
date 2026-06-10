import { Router } from "express";
import { db } from "@workspace/db";
import { settings } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router = Router();

async function ensureSettings() {
  const existing = await db.select().from(settings).limit(1);
  if (existing[0]) return existing[0];
  const [created] = await db.insert(settings).values({}).returning();
  return created;
}

router.get("/settings", async (_req, res) => {
  const s = await ensureSettings();
  res.json({ ...s, updatedAt: s.updatedAt.toISOString() });
});

router.patch("/settings", async (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const existing = await ensureSettings();
  const [updated] = await db
    .update(settings)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(settings.id, existing.id))
    .returning();
  res.json({ ...updated, updatedAt: updated.updatedAt.toISOString() });
});

export default router;
