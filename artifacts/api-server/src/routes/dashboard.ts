import { Router } from "express";
import { db, leadsTable, usersTable, meetingNotesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { computeWarnings } from "../lib/warnings";

const router = Router();

function formatLead(lead: typeof leadsTable.$inferSelect, ownerName: string) {
  const warnings = computeWarnings(lead);
  return { ...lead, ownerName, hasWarnings: warnings.length > 0, warningMessages: warnings };
}

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const leads = await db.select().from(leadsTable);
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const totalLeads = leads.length;
  const hotLeads = leads.filter(l => l.priority === "hot").length;
  const followupsDueToday = leads.filter(l => l.nextFollowupDate === todayStr).length;
  const overdueFollowups = leads.filter(l => l.nextFollowupDate && l.nextFollowupDate < todayStr &&
    !["Converted", "Not Relevant / Closed", "Long-Term Nurture"].includes(l.stage)).length;
  const convertedLeads = leads.filter(l => l.stage === "Converted").length;
  const nurtureleads = leads.filter(l => l.stage === "Long-Term Nurture").length;
  const closedLeads = leads.filter(l => l.stage === "Not Relevant / Closed").length;
  const proposalsWaiting = leads.filter(l => l.stage === "Proposal Sent").length;
  const leadsNoAction = leads.filter(l => !l.nextAction &&
    !["Converted", "Not Relevant / Closed", "Long-Term Nurture"].includes(l.stage)).length;

  // Count meetings this week from meeting notes
  const meetings = await db.select().from(meetingNotesTable);
  const meetingsThisWeek = meetings.filter(m => m.meetingDate >= todayStr && m.meetingDate <= weekEnd).length;

  res.json({
    totalLeads,
    hotLeads,
    followupsDueToday,
    overdueFollowups,
    meetingsThisWeek,
    convertedLeads,
    nurtureleads,
    closedLeads,
    proposalsWaiting,
    leadsNoAction,
  });
});

router.get("/dashboard/today", requireAuth, async (req, res): Promise<void> => {
  const leads = await db.select().from(leadsTable);
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const fmt = (l: typeof leadsTable.$inferSelect) => formatLead(l, userMap.get(l.ownerId) ?? "Unknown");
  const activeStages = ["New Contact","First Conversation Done","Qualified","Need Discovery Meeting",
    "Solution Fit Identified","Meeting Confirmed","Proposal / Demo Needed","Proposal Sent",
    "Follow-up Required","Negotiation / Decision"];

  const active = leads.filter(l => activeStages.includes(l.stage));

  const todayFollowups = active.filter(l => l.nextFollowupDate === todayStr).map(fmt);
  const overdueFollowups = active.filter(l => l.nextFollowupDate && l.nextFollowupDate < todayStr).map(fmt);
  const meetingsToday = leads.filter(l => l.stage === "Meeting Confirmed").map(fmt);
  const hotLeads = leads.filter(l => l.priority === "hot").map(fmt);
  const stuckLeads = active.filter(l => l.stageUpdatedAt < sevenDaysAgo).map(fmt);
  const proposalsWaiting = leads.filter(l => l.stage === "Proposal Sent").map(fmt);
  const leadsNoAction = active.filter(l => !l.nextAction).map(fmt);

  // Top 5 recommended actions
  const scored: { lead: typeof leadsTable.$inferSelect; score: number; reason: string }[] = [];

  for (const lead of active) {
    let score = 0;
    let reason = "";

    if (lead.priority === "hot") { score += 100; reason = "Hot priority lead"; }
    if (lead.nextFollowupDate && lead.nextFollowupDate < todayStr) { score += 90; reason = reason || "Follow-up is overdue"; }
    if (lead.stage === "Proposal Sent") { score += 80; reason = reason || "Proposal sent — waiting for response"; }
    if (lead.stage === "Meeting Confirmed") { score += 75; reason = reason || "Meeting confirmed — follow up"; }
    if (lead.stageUpdatedAt < sevenDaysAgo) { score += 70; reason = reason || "Lead stuck for 7+ days"; }
    if (lead.stage === "Qualified" && !["Need Discovery Meeting"].includes(lead.stage)) { score += 60; reason = reason || "Qualified lead needs discovery meeting"; }
    if (!lead.nextAction) { score += 50; reason = reason || "No next action assigned"; }

    if (score > 0) {
      scored.push({ lead, score, reason });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topActions = scored.slice(0, 5).map(({ lead, reason }) => ({
    leadId: lead.id,
    leadName: lead.fullName,
    organization: lead.organization,
    reason,
    nextAction: lead.nextAction,
    ownerId: lead.ownerId,
    ownerName: userMap.get(lead.ownerId) ?? "Unknown",
    priority: lead.priority,
  }));

  res.json({
    todayFollowups,
    overdueFollowups,
    meetingsToday,
    hotLeads,
    stuckLeads,
    proposalsWaiting,
    leadsNoAction,
    topActions,
  });
});

router.get("/dashboard/leads-by-stage", requireAuth, async (req, res): Promise<void> => {
  const leads = await db.select().from(leadsTable);
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const stages = [
    "New Contact","First Conversation Done","Qualified","Need Discovery Meeting",
    "Solution Fit Identified","Meeting Confirmed","Proposal / Demo Needed","Proposal Sent",
    "Follow-up Required","Negotiation / Decision","Converted","Long-Term Nurture","Not Relevant / Closed"
  ];

  const groups = stages.map(stage => ({
    stage,
    count: leads.filter(l => l.stage === stage).length,
    leads: leads.filter(l => l.stage === stage).map(l => ({
      ...l,
      ownerName: userMap.get(l.ownerId) ?? "Unknown",
      hasWarnings: computeWarnings(l).length > 0,
      warningMessages: computeWarnings(l),
    })),
  }));

  res.json(groups);
});

router.get("/dashboard/leads-by-owner", requireAuth, async (req, res): Promise<void> => {
  const leads = await db.select().from(leadsTable);
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);

  const result = users.map(user => ({
    ownerId: user.id,
    ownerName: user.name,
    count: leads.filter(l => l.ownerId === user.id).length,
    hotCount: leads.filter(l => l.ownerId === user.id && l.priority === "hot").length,
  })).filter(u => u.count > 0);

  res.json(result);
});

router.get("/dashboard/top-actions", requireAuth, async (req, res): Promise<void> => {
  const leads = await db.select().from(leadsTable);
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const activeStages = ["New Contact","First Conversation Done","Qualified","Need Discovery Meeting",
    "Solution Fit Identified","Meeting Confirmed","Proposal / Demo Needed","Proposal Sent",
    "Follow-up Required","Negotiation / Decision"];

  const active = leads.filter(l => activeStages.includes(l.stage));
  const scored: { lead: typeof leadsTable.$inferSelect; score: number; reason: string }[] = [];

  for (const lead of active) {
    let score = 0;
    let reason = "";
    if (lead.priority === "hot") { score += 100; reason = "Hot priority lead"; }
    if (lead.nextFollowupDate && lead.nextFollowupDate < todayStr) { score += 90; reason = reason || "Follow-up is overdue"; }
    if (lead.stage === "Proposal Sent") { score += 80; reason = reason || "Proposal sent — waiting for response"; }
    if (lead.stage === "Meeting Confirmed") { score += 75; reason = reason || "Meeting confirmed"; }
    if (lead.stageUpdatedAt < sevenDaysAgo) { score += 70; reason = reason || "Lead stuck 7+ days"; }
    if (!lead.nextAction) { score += 50; reason = reason || "No next action assigned"; }
    if (score > 0) scored.push({ lead, score, reason });
  }

  scored.sort((a, b) => b.score - a.score);
  const result = scored.slice(0, 5).map(({ lead, reason }) => ({
    leadId: lead.id,
    leadName: lead.fullName,
    organization: lead.organization,
    reason,
    nextAction: lead.nextAction,
    ownerId: lead.ownerId,
    ownerName: userMap.get(lead.ownerId) ?? "Unknown",
    priority: lead.priority,
  }));

  res.json(result);
});

export default router;
