import type { Lead } from "@workspace/db";

const ACTIVE_STAGES = [
  "New Contact",
  "First Conversation Done",
  "Qualified",
  "Need Discovery Meeting",
  "Solution Fit Identified",
  "Meeting Confirmed",
  "Proposal / Demo Needed",
  "Proposal Sent",
  "Follow-up Required",
  "Negotiation / Decision",
];

export function isActiveStage(stage: string): boolean {
  return ACTIVE_STAGES.includes(stage);
}

export function computeWarnings(lead: Lead): string[] {
  const warnings: string[] = [];
  const now = new Date();

  if (!isActiveStage(lead.stage)) return [];

  if (!lead.nextAction) {
    warnings.push("No next action assigned");
  }

  if (!lead.nextFollowupDate) {
    warnings.push("No follow-up date set");
  } else {
    const followupDate = new Date(lead.nextFollowupDate);
    if (followupDate < now) {
      warnings.push("Follow-up is overdue");
    }
  }

  if (lead.priority === "hot") {
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    if (lead.updatedAt < threeDaysAgo) {
      warnings.push("Hot lead not updated in 3+ days");
    }
  }

  if (lead.stage === "Proposal Sent") {
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    if (lead.updatedAt < twoDaysAgo) {
      warnings.push("Proposal sent 2+ days ago with no response");
    }
  }

  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  if (lead.stageUpdatedAt < sevenDaysAgo) {
    warnings.push("Lead stuck in same stage for 7+ days");
  }

  return warnings;
}
