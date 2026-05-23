import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const meetingNotesTable = pgTable("meeting_notes", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  meetingDate: text("meeting_date").notNull(),
  scheduledAt: text("scheduled_at"),
  duration: integer("duration"),
  location: text("location"),
  meetingLink: text("meeting_link"),
  status: text("status").notNull().default("scheduled"),
  meetingType: text("meeting_type").notNull(),
  participants: text("participants"),
  agendaDiscussed: text("agenda_discussed"),
  painPointsIdentified: text("pain_points_identified"),
  aliphServicesDiscussed: text("aliph_services_discussed"),
  opportunityType: text("opportunity_type"),
  keyDecisionMakerStatus: text("key_decision_maker_status"),
  outcome: text("outcome"),
  nextStep: text("next_step"),
  googleEventId: text("google_event_id"),
  microsoftEventId: text("microsoft_event_id"),
  calendarSyncStatus: text("calendar_sync_status").notNull().default("none"),
  createdById: integer("created_by_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMeetingNoteSchema = createInsertSchema(meetingNotesTable).omit({
  id: true,
  createdAt: true,
  googleEventId: true,
  microsoftEventId: true,
  calendarSyncStatus: true,
});
export type InsertMeetingNote = z.infer<typeof insertMeetingNoteSchema>;
export type MeetingNote = typeof meetingNotesTable.$inferSelect;
