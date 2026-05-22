import { Router } from "express";
import { db, leadsTable, usersTable, remindersTable } from "@workspace/db";
import { eq, and, ilike, or } from "drizzle-orm";
import {
  ListLeadsQueryParams,
  CreateLeadBody,
  GetLeadParams,
  UpdateLeadParams,
  UpdateLeadBody,
  DeleteLeadParams,
  UpdateLeadStageParams,
  UpdateLeadStageBody,
  ApplyQuickOutcomeParams,
  ApplyQuickOutcomeBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { logActivity } from "../lib/activity";
import { computeWarnings } from "../lib/warnings";
import {
  meetingNotesTable,
  commentsTable,
  commitmentsTable,
  activitiesTable,
} from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

function formatLead(lead: typeof leadsTable.$inferSelect, ownerName: string) {
  const warnings = computeWarnings(lead);
  return {
    ...lead,
    ownerName,
    hasWarnings: warnings.length > 0,
    warningMessages: warnings,
  };
}

router.get("/leads", requireAuth, async (req, res): Promise<void> => {
  const queryParams = ListLeadsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const { stage, priority, ownerId, search, leadType, temperature } = queryParams.data;

  let allLeads = await db.select().from(leadsTable).orderBy(desc(leadsTable.updatedAt));

  if (stage) allLeads = allLeads.filter(l => l.stage === stage);
  if (priority) allLeads = allLeads.filter(l => l.priority === priority);
  if (ownerId) allLeads = allLeads.filter(l => l.ownerId === ownerId);
  if (leadType) allLeads = allLeads.filter(l => l.leadType === leadType);
  if (temperature) allLeads = allLeads.filter(l => l.temperature === temperature);
  if (search) {
    const s = search.toLowerCase();
    allLeads = allLeads.filter(l =>
      l.fullName.toLowerCase().includes(s) ||
      l.organization.toLowerCase().includes(s) ||
      (l.email?.toLowerCase().includes(s) ?? false)
    );
  }

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const result = allLeads.map(l => formatLead(l, userMap.get(l.ownerId) ?? "Unknown"));
  res.json(result);
});

router.post("/leads", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateLeadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const insertData = {
    ...parsed.data,
    nextFollowupDate: parsed.data.nextFollowupDate instanceof Date
      ? parsed.data.nextFollowupDate.toISOString().split("T")[0]
      : (parsed.data.nextFollowupDate ?? null),
  };

  const [lead] = await db.insert(leadsTable).values(insertData as any).returning();

  await logActivity(lead.id, "lead_created", `Lead created by ${req.user!.name}`, req.user!.id);

  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, lead.ownerId));

  res.status(201).json(formatLead(lead, owner?.name ?? "Unknown"));
});

router.get("/leads/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetLeadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, params.data.id));
  if (!lead) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, lead.ownerId));

  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const [meetings, comments, commitments, activities] = await Promise.all([
    db.select().from(meetingNotesTable).where(eq(meetingNotesTable.leadId, lead.id)).orderBy(desc(meetingNotesTable.meetingDate)),
    db.select().from(commentsTable).where(eq(commentsTable.leadId, lead.id)).orderBy(commentsTable.createdAt),
    db.select().from(commitmentsTable).where(eq(commitmentsTable.leadId, lead.id)).orderBy(commitmentsTable.createdAt),
    db.select().from(activitiesTable).where(eq(activitiesTable.leadId, lead.id)).orderBy(desc(activitiesTable.createdAt)),
  ]);

  const base = formatLead(lead, owner?.name ?? "Unknown");
  res.json({
    ...base,
    meetings: meetings.map(m => ({ ...m, createdByName: userMap.get(m.createdById) ?? "Unknown" })),
    comments: comments.map(c => ({ ...c, authorName: userMap.get(c.authorId) ?? "Unknown" })),
    commitments: commitments.map(c => ({ ...c, createdByName: userMap.get(c.createdById) ?? "Unknown" })),
    activities: activities.map(a => ({ ...a, createdByName: userMap.get(a.createdById) ?? "Unknown" })),
  });
});

router.patch("/leads/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateLeadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLeadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(leadsTable).where(eq(leadsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };

  if (parsed.data.nextFollowupDate instanceof Date) {
    updateData.nextFollowupDate = parsed.data.nextFollowupDate.toISOString().split("T")[0];
  }

  if (parsed.data.stage && parsed.data.stage !== existing.stage) {
    updateData.stageUpdatedAt = new Date();
    await logActivity(params.data.id, "stage_changed", `Stage changed from "${existing.stage}" to "${parsed.data.stage}"`, req.user!.id);
  }
  if (parsed.data.ownerId && parsed.data.ownerId !== existing.ownerId) {
    const [newOwner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, parsed.data.ownerId));
    await logActivity(params.data.id, "owner_changed", `Owner changed to ${newOwner?.name ?? "Unknown"}`, req.user!.id);
  }
  if (parsed.data.priority && parsed.data.priority !== existing.priority) {
    await logActivity(params.data.id, "priority_changed", `Priority changed to ${parsed.data.priority}`, req.user!.id);
  }
  if (parsed.data.nextAction && parsed.data.nextAction !== existing.nextAction) {
    await logActivity(params.data.id, "next_action_updated", `Next action updated: ${parsed.data.nextAction}`, req.user!.id);
  }
  if (parsed.data.nextFollowupDate) {
    const newDate = parsed.data.nextFollowupDate instanceof Date
      ? parsed.data.nextFollowupDate.toISOString().split("T")[0]
      : String(parsed.data.nextFollowupDate);
    if (newDate !== existing.nextFollowupDate) {
      await logActivity(params.data.id, "followup_date_changed", `Follow-up date set to ${newDate}`, req.user!.id);
    }
  }

  const [lead] = await db.update(leadsTable).set(updateData).where(eq(leadsTable.id, params.data.id)).returning();
  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, lead.ownerId));

  res.json(formatLead(lead, owner?.name ?? "Unknown"));
});

router.delete("/leads/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteLeadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  if (req.user!.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  await db.delete(leadsTable).where(eq(leadsTable.id, params.data.id));
  res.json({ message: "Lead deleted" });
});

router.patch("/leads/:id/stage", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateLeadStageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLeadStageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(leadsTable).where(eq(leadsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }

  const [lead] = await db.update(leadsTable)
    .set({ stage: parsed.data.stage, stageUpdatedAt: new Date() })
    .where(eq(leadsTable.id, params.data.id))
    .returning();

  await logActivity(params.data.id, "stage_changed", `Stage changed from "${existing.stage}" to "${parsed.data.stage}"`, req.user!.id);

  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, lead.ownerId));
  res.json(formatLead(lead, owner?.name ?? "Unknown"));
});

router.post("/leads/:id/quick-outcome", requireAuth, async (req, res): Promise<void> => {
  const params = ApplyQuickOutcomeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ApplyQuickOutcomeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const outcomeMap: Record<string, { stage: string; nextAction: string; followupDays: number }> = {
    interested: { stage: "Qualified", nextAction: "Schedule discovery call", followupDays: 2 },
    need_proposal: { stage: "Proposal / Demo Needed", nextAction: "Send proposal", followupDays: 1 },
    need_demo: { stage: "Proposal / Demo Needed", nextAction: "Schedule demo", followupDays: 1 },
    need_internal_discussion: { stage: "Follow-up Required", nextAction: "Follow up", followupDays: 3 },
    asked_to_follow_up_later: { stage: "Follow-up Required", nextAction: "Follow up", followupDays: 7 },
    introduced_another_person: { stage: "First Conversation Done", nextAction: "Schedule discovery call", followupDays: 3 },
    not_relevant: { stage: "Not Relevant / Closed", nextAction: "Close lead", followupDays: 0 },
    converted: { stage: "Converted", nextAction: "Close lead", followupDays: 0 },
  };

  const suggestion = outcomeMap[parsed.data.outcome];
  if (!suggestion) {
    res.status(400).json({ error: "Unknown outcome" });
    return;
  }

  const followupDate = suggestion.followupDays > 0
    ? new Date(Date.now() + suggestion.followupDays * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
    : undefined;

  const [lead] = await db.update(leadsTable)
    .set({
      stage: suggestion.stage,
      nextAction: suggestion.nextAction,
      ...(followupDate ? { nextFollowupDate: followupDate } : {}),
      stageUpdatedAt: new Date(),
    })
    .where(eq(leadsTable.id, params.data.id))
    .returning();

  await logActivity(params.data.id, "quick_outcome_applied", `Quick outcome applied: ${parsed.data.outcome} → Stage: ${suggestion.stage}`, req.user!.id);

  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, lead.ownerId));
  res.json(formatLead(lead, owner?.name ?? "Unknown"));
});

export default router;
