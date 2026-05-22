import { Router } from "express";
import { db, leadsTable, usersTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { ListFollowupsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/followups", requireAuth, async (req, res): Promise<void> => {
  const queryParams = ListFollowupsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const { filter, ownerId } = queryParams.data;
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const activeStages = ["New Contact","First Conversation Done","Qualified","Need Discovery Meeting",
    "Solution Fit Identified","Meeting Confirmed","Proposal / Demo Needed","Proposal Sent",
    "Follow-up Required","Negotiation / Decision"];

  let leads = await db.select().from(leadsTable);
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const userMap = new Map(users.map(u => [u.id, u.name]));

  const userId = req.user!.id;

  if (ownerId) leads = leads.filter(l => l.ownerId === ownerId);

  switch (filter) {
    case "my":
      leads = leads.filter(l => l.ownerId === userId);
      break;
    case "today":
      leads = leads.filter(l => l.nextFollowupDate === todayStr && activeStages.includes(l.stage));
      break;
    case "overdue":
      leads = leads.filter(l => l.nextFollowupDate && l.nextFollowupDate < todayStr && activeStages.includes(l.stage));
      break;
    case "upcoming":
      leads = leads.filter(l => l.nextFollowupDate && l.nextFollowupDate > todayStr && l.nextFollowupDate <= threeDaysLater && activeStages.includes(l.stage));
      break;
    case "hot":
      leads = leads.filter(l => l.priority === "hot" && activeStages.includes(l.stage));
      break;
    case "no-action":
      leads = leads.filter(l => !l.nextAction && activeStages.includes(l.stage));
      break;
    default:
      leads = leads.filter(l => activeStages.includes(l.stage));
      break;
  }

  const result = leads.map(l => ({
    leadId: l.id,
    leadName: l.fullName,
    organization: l.organization,
    ownerId: l.ownerId,
    ownerName: userMap.get(l.ownerId) ?? "Unknown",
    priority: l.priority,
    stage: l.stage,
    nextAction: l.nextAction,
    nextFollowupDate: l.nextFollowupDate,
    isOverdue: !!(l.nextFollowupDate && l.nextFollowupDate < todayStr),
    isDueToday: l.nextFollowupDate === todayStr,
  }));

  // Sort: overdue first, then today, then by date
  result.sort((a, b) => {
    if (a.isOverdue && !b.isOverdue) return -1;
    if (!a.isOverdue && b.isOverdue) return 1;
    if (a.isDueToday && !b.isDueToday) return -1;
    if (!a.isDueToday && b.isDueToday) return 1;
    return (a.nextFollowupDate ?? "").localeCompare(b.nextFollowupDate ?? "");
  });

  res.json(result);
});

export default router;
