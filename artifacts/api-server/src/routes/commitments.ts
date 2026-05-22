import { Router } from "express";
import { db, commitmentsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListCommitmentsParams,
  CreateCommitmentParams,
  CreateCommitmentBody,
  UpdateCommitmentParams,
  UpdateCommitmentBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { logActivity } from "../lib/activity";

const router = Router();

router.get("/leads/:leadId/commitments", requireAuth, async (req, res): Promise<void> => {
  const params = ListCommitmentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const commitments = await db.select().from(commitmentsTable)
    .where(eq(commitmentsTable.leadId, params.data.leadId))
    .orderBy(commitmentsTable.createdAt);

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const result = commitments.map(c => ({
    ...c,
    createdByName: userMap.get(c.createdById) ?? "Unknown",
  }));

  res.json(result);
});

router.post("/leads/:leadId/commitments", requireAuth, async (req, res): Promise<void> => {
  const params = CreateCommitmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateCommitmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [commitment] = await db.insert(commitmentsTable).values({
    ...parsed.data,
    dueDate: parsed.data.dueDate instanceof Date
      ? parsed.data.dueDate.toISOString().split("T")[0]
      : (parsed.data.dueDate ?? null),
    leadId: params.data.leadId,
    createdById: req.user!.id,
  } as any).returning();

  await logActivity(
    params.data.leadId,
    "commitment_added",
    `Commitment added: ${parsed.data.description}`,
    req.user!.id
  );

  res.status(201).json({ ...commitment, createdByName: req.user!.name });
});

router.patch("/leads/:leadId/commitments/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateCommitmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCommitmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.dueDate instanceof Date) {
    updateData.dueDate = parsed.data.dueDate.toISOString().split("T")[0];
  }

  const [commitment] = await db.update(commitmentsTable)
    .set(updateData)
    .where(and(eq(commitmentsTable.id, params.data.id), eq(commitmentsTable.leadId, params.data.leadId)))
    .returning();

  if (!commitment) {
    res.status(404).json({ error: "Commitment not found" });
    return;
  }

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  res.json({ ...commitment, createdByName: userMap.get(commitment.createdById) ?? "Unknown" });
});

export default router;
