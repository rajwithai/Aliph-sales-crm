import { Router } from "express";
import { db, remindersTable, leadsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { ListRemindersQueryParams, UpdateReminderParams, UpdateReminderBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/reminders", requireAuth, async (req, res): Promise<void> => {
  const queryParams = ListRemindersQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const user = req.user!;
  let query = db.select().from(remindersTable);

  let conditions = user.role !== "admin"
    ? [eq(remindersTable.ownerId, user.id)]
    : [];

  if (queryParams.data.status) {
    conditions.push(eq(remindersTable.status, queryParams.data.status));
  }

  const reminders = conditions.length > 0
    ? await query.where(and(...conditions)).orderBy(remindersTable.createdAt)
    : await query.orderBy(remindersTable.createdAt);

  const leads = await db.select({ id: leadsTable.id, fullName: leadsTable.fullName, organization: leadsTable.organization }).from(leadsTable);
  const leadMap = new Map(leads.map(l => [l.id, l]));

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const result = reminders.map(r => ({
    ...r,
    leadName: leadMap.get(r.leadId)?.fullName ?? "Unknown",
    organization: leadMap.get(r.leadId)?.organization ?? "",
    ownerName: userMap.get(r.ownerId) ?? "Unknown",
  }));

  res.json(result);
});

router.post("/leads/:leadId/reminders", requireAuth, async (req, res): Promise<void> => {
  const leadId = parseInt(String(req.params.leadId));
  if (isNaN(leadId)) {
    res.status(400).json({ error: "Invalid lead ID" });
    return;
  }

  const { reminderType, dueAt } = req.body;
  if (!reminderType) {
    res.status(400).json({ error: "reminderType is required" });
    return;
  }

  const [reminder] = await db.insert(remindersTable).values({
    leadId,
    ownerId: req.user!.id,
    reminderType,
    dueAt: dueAt ? new Date(dueAt) : undefined,
    status: "pending",
  }).returning();

  const [lead] = await db.select({ fullName: leadsTable.fullName, organization: leadsTable.organization })
    .from(leadsTable).where(eq(leadsTable.id, leadId));

  res.status(201).json({
    ...reminder,
    leadName: lead?.fullName ?? "Unknown",
    organization: lead?.organization ?? "",
    ownerName: req.user!.name,
  });
});

router.patch("/reminders/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateReminderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reminder] = await db.update(remindersTable)
    .set(parsed.data)
    .where(eq(remindersTable.id, params.data.id))
    .returning();

  if (!reminder) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  const [lead] = await db.select({ fullName: leadsTable.fullName, organization: leadsTable.organization })
    .from(leadsTable).where(eq(leadsTable.id, reminder.leadId));
  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, reminder.ownerId));

  res.json({
    ...reminder,
    leadName: lead?.fullName ?? "Unknown",
    organization: lead?.organization ?? "",
    ownerName: owner?.name ?? "Unknown",
  });
});

export default router;
