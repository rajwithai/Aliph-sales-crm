import { Router } from "express";
import { db, commentsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListCommentsParams,
  CreateCommentParams,
  CreateCommentBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { logActivity } from "../lib/activity";

const router = Router();

router.get("/leads/:leadId/comments", requireAuth, async (req, res): Promise<void> => {
  const params = ListCommentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const comments = await db.select().from(commentsTable)
    .where(eq(commentsTable.leadId, params.data.leadId))
    .orderBy(commentsTable.createdAt);

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const result = comments.map(c => ({
    ...c,
    authorName: userMap.get(c.authorId) ?? "Unknown",
  }));

  res.json(result);
});

router.post("/leads/:leadId/comments", requireAuth, async (req, res): Promise<void> => {
  const params = CreateCommentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [comment] = await db.insert(commentsTable).values({
    ...parsed.data,
    leadId: params.data.leadId,
    authorId: req.user!.id,
  }).returning();

  await logActivity(
    params.data.leadId,
    "comment_added",
    `Comment added by ${req.user!.name}`,
    req.user!.id
  );

  res.status(201).json({ ...comment, authorName: req.user!.name });
});

export default router;
