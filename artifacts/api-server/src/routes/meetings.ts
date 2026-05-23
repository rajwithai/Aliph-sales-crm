import { Router } from "express";
import { db, meetingNotesTable, usersTable, leadsTable } from "@workspace/db";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import {
  ListMeetingNotesParams,
  CreateMeetingNoteParams,
  CreateMeetingNoteBody,
  UpdateMeetingNoteParams,
  UpdateMeetingNoteBody,
  DeleteMeetingNoteParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { logActivity } from "../lib/activity";
import { syncMeetingToCalendar } from "../lib/calendar-sync";

const router = Router();

router.get("/meetings", requireAuth, async (req, res): Promise<void> => {
  const { status, from, to } = req.query as { status?: string; from?: string; to?: string };

  let query = db
    .select({
      id: meetingNotesTable.id,
      leadId: meetingNotesTable.leadId,
      meetingDate: meetingNotesTable.meetingDate,
      scheduledAt: meetingNotesTable.scheduledAt,
      duration: meetingNotesTable.duration,
      location: meetingNotesTable.location,
      meetingLink: meetingNotesTable.meetingLink,
      status: meetingNotesTable.status,
      meetingType: meetingNotesTable.meetingType,
      participants: meetingNotesTable.participants,
      agendaDiscussed: meetingNotesTable.agendaDiscussed,
      painPointsIdentified: meetingNotesTable.painPointsIdentified,
      aliphServicesDiscussed: meetingNotesTable.aliphServicesDiscussed,
      opportunityType: meetingNotesTable.opportunityType,
      keyDecisionMakerStatus: meetingNotesTable.keyDecisionMakerStatus,
      outcome: meetingNotesTable.outcome,
      nextStep: meetingNotesTable.nextStep,
      googleEventId: meetingNotesTable.googleEventId,
      microsoftEventId: meetingNotesTable.microsoftEventId,
      calendarSyncStatus: meetingNotesTable.calendarSyncStatus,
      createdById: meetingNotesTable.createdById,
      createdAt: meetingNotesTable.createdAt,
      leadName: leadsTable.fullName,
      leadOrganization: leadsTable.organization,
      ownerName: usersTable.name,
    })
    .from(meetingNotesTable)
    .innerJoin(leadsTable, eq(meetingNotesTable.leadId, leadsTable.id))
    .innerJoin(usersTable, eq(leadsTable.ownerId, usersTable.id))
    .$dynamic();

  const conditions = [];
  if (status) conditions.push(eq(meetingNotesTable.status, status));
  if (from) conditions.push(gte(meetingNotesTable.meetingDate, from));
  if (to) conditions.push(lte(meetingNotesTable.meetingDate, to));

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const rows = await query.orderBy(desc(meetingNotesTable.meetingDate));

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const result = rows.map((r) => ({ ...r, createdByName: userMap.get(r.createdById) ?? "Unknown" }));
  res.json(result);
});

router.get("/leads/:leadId/meetings", requireAuth, async (req, res): Promise<void> => {
  const params = ListMeetingNotesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const notes = await db.select().from(meetingNotesTable)
    .where(eq(meetingNotesTable.leadId, params.data.leadId))
    .orderBy(desc(meetingNotesTable.meetingDate));

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const result = notes.map((n) => ({
    ...n,
    createdByName: userMap.get(n.createdById) ?? "Unknown",
  }));

  res.json(result);
});

router.post("/leads/:leadId/meetings", requireAuth, async (req, res): Promise<void> => {
  const params = CreateMeetingNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateMeetingNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [note] = await db.insert(meetingNotesTable).values({
    ...parsed.data,
    meetingDate: parsed.data.meetingDate instanceof Date
      ? parsed.data.meetingDate.toISOString().split("T")[0]
      : parsed.data.meetingDate,
    leadId: params.data.leadId,
    createdById: req.user!.id,
  }).returning();

  await logActivity(
    params.data.leadId,
    "meeting_note_added",
    `Meeting scheduled: ${parsed.data.meetingType} on ${parsed.data.meetingDate}`,
    req.user!.id
  );

  if (note.status === "confirmed") {
    syncMeetingToCalendar(note.id, req.user!.id, "create", req.log).catch(() => {});
  }

  res.status(201).json({ ...note, createdByName: req.user!.name });
});

router.patch("/leads/:leadId/meetings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateMeetingNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMeetingNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.meetingDate instanceof Date) {
    updateData.meetingDate = parsed.data.meetingDate.toISOString().split("T")[0];
  }

  const [before] = await db.select({ status: meetingNotesTable.status })
    .from(meetingNotesTable)
    .where(and(eq(meetingNotesTable.id, params.data.id), eq(meetingNotesTable.leadId, params.data.leadId)));

  const [note] = await db.update(meetingNotesTable)
    .set(updateData)
    .where(and(eq(meetingNotesTable.id, params.data.id), eq(meetingNotesTable.leadId, params.data.leadId)))
    .returning();

  if (!note) {
    res.status(404).json({ error: "Meeting note not found" });
    return;
  }

  const prevStatus = before?.status;
  const newStatus = note.status;
  const hasCalendarEvent = !!(note.googleEventId || note.microsoftEventId);

  if (newStatus === "cancelled" && hasCalendarEvent) {
    syncMeetingToCalendar(note.id, req.user!.id, "delete", req.log).catch(() => {});
  } else if (newStatus === "confirmed" && prevStatus !== "confirmed") {
    syncMeetingToCalendar(note.id, req.user!.id, "create", req.log).catch(() => {});
  } else if (newStatus === "confirmed" && prevStatus === "confirmed") {
    syncMeetingToCalendar(note.id, req.user!.id, "update", req.log).catch(() => {});
  } else if (newStatus === "completed" && hasCalendarEvent) {
    syncMeetingToCalendar(note.id, req.user!.id, "update", req.log).catch(() => {});
  }

  res.json({ ...note, createdByName: req.user!.name });
});

router.post("/leads/:leadId/meetings/:id/confirm", requireAuth, async (req, res): Promise<void> => {
  const leadId = parseInt(String(req.params.leadId), 10);
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(leadId) || isNaN(id)) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const [before] = await db.select().from(meetingNotesTable)
    .where(and(eq(meetingNotesTable.id, id), eq(meetingNotesTable.leadId, leadId)));

  if (!before) {
    res.status(404).json({ error: "Meeting note not found" });
    return;
  }

  const [note] = await db.update(meetingNotesTable)
    .set({ status: "confirmed" })
    .where(and(eq(meetingNotesTable.id, id), eq(meetingNotesTable.leadId, leadId)))
    .returning();

  const action = before.googleEventId || before.microsoftEventId ? "update" : "create";
  syncMeetingToCalendar(note.id, req.user!.id, action, req.log).catch(() => {});

  await logActivity(leadId, "meeting_confirmed", `Meeting confirmed: ${note.meetingType} on ${note.meetingDate}`, req.user!.id);

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  res.json({ ...note, status: "confirmed", createdByName: userMap.get(note.createdById) ?? "Unknown" });
});

router.post("/leads/:leadId/meetings/:id/sync", requireAuth, async (req, res): Promise<void> => {
  const leadId = parseInt(String(req.params.leadId), 10);
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(leadId) || isNaN(id)) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const [note] = await db.select().from(meetingNotesTable)
    .where(and(eq(meetingNotesTable.id, id), eq(meetingNotesTable.leadId, leadId)));

  if (!note) {
    res.status(404).json({ error: "Meeting not found" });
    return;
  }

  if (note.status !== "confirmed") {
    res.status(400).json({ error: "Only confirmed meetings can be synced to calendar" });
    return;
  }

  await db.update(meetingNotesTable)
    .set({ calendarSyncStatus: "none" })
    .where(eq(meetingNotesTable.id, id));

  const action = note.googleEventId || note.microsoftEventId ? "update" : "create";
  syncMeetingToCalendar(note.id, req.user!.id, action, req.log).catch(() => {});

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  res.json({ ...note, calendarSyncStatus: "none", createdByName: userMap.get(note.createdById) ?? "Unknown" });
});

router.delete("/leads/:leadId/meetings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteMeetingNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [note] = await db.select().from(meetingNotesTable)
    .where(and(eq(meetingNotesTable.id, params.data.id), eq(meetingNotesTable.leadId, params.data.leadId)));

  if (note && (note.googleEventId || note.microsoftEventId)) {
    syncMeetingToCalendar(note.id, req.user!.id, "delete", req.log).catch(() => {});
  }

  await db.delete(meetingNotesTable)
    .where(and(eq(meetingNotesTable.id, params.data.id), eq(meetingNotesTable.leadId, params.data.leadId)));

  res.json({ message: "Meeting note deleted" });
});

export default router;
