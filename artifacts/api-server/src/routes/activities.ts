import { Router } from "express";
import { db, activitiesTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ListActivitiesParams } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/leads/:leadId/activities", requireAuth, async (req, res): Promise<void> => {
  const params = ListActivitiesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const activities = await db.select().from(activitiesTable)
    .where(eq(activitiesTable.leadId, params.data.leadId))
    .orderBy(desc(activitiesTable.createdAt));

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const result = activities.map(a => ({
    ...a,
    createdByName: userMap.get(a.createdById) ?? "Unknown",
  }));

  res.json(result);
});

export default router;
