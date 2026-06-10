import { Router } from "express";
import { db } from "@workspace/db";
import { folders } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateFolderBody,
  UpdateFolderParams,
  UpdateFolderBody,
  DeleteFolderParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/folders", async (_req, res) => {
  const all = await db.select().from(folders);
  res.json(all.map((f) => ({ ...f, createdAt: f.createdAt.toISOString() })));
});

router.post("/folders", async (req, res) => {
  const parsed = CreateFolderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const [folder] = await db.insert(folders).values({ name: parsed.data.name }).returning();
  res.status(201).json({ ...folder, createdAt: folder.createdAt.toISOString() });
});

router.patch("/folders/:id", async (req, res) => {
  const parsedParams = UpdateFolderParams.safeParse(req.params);
  const parsedBody = UpdateFolderBody.safeParse(req.body);
  if (!parsedParams.success || !parsedBody.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [updated] = await db
    .update(folders)
    .set({ name: parsedBody.data.name })
    .where(eq(folders.id, parsedParams.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
});

router.delete("/folders/:id", async (req, res) => {
  const parsed = DeleteFolderParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db.delete(folders).where(eq(folders.id, parsed.data.id));
  res.status(204).send();
});

export default router;
