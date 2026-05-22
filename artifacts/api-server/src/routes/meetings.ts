import { Router } from "express";
import { db, meetingNotesTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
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

const router = Router();

router.get("/leads/:leadId/meetings", requireAuth, async (req, res): Promise<void> => {
  const params = ListMeetingNotesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const notes = await db.select().from(meetingNotesTable)
    .where(eq(meetingNotesTable.leadId, params.data.leadId))
    .orderBy(meetingNotesTable.meetingDate);

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const result = notes.map(n => ({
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
    `Meeting note added: ${parsed.data.meetingType} on ${parsed.data.meetingDate}`,
    req.user!.id
  );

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

  const [note] = await db.update(meetingNotesTable)
    .set(updateData)
    .where(and(eq(meetingNotesTable.id, params.data.id), eq(meetingNotesTable.leadId, params.data.leadId)))
    .returning();

  if (!note) {
    res.status(404).json({ error: "Meeting note not found" });
    return;
  }

  res.json({ ...note, createdByName: req.user!.name });
});

router.delete("/leads/:leadId/meetings/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteMeetingNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(meetingNotesTable)
    .where(and(eq(meetingNotesTable.id, params.data.id), eq(meetingNotesTable.leadId, params.data.leadId)));

  res.json({ message: "Meeting note deleted" });
});

export default router;
