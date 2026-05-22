import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  organization: text("organization").notNull(),
  role: text("role").notNull(),
  leadType: text("lead_type").notNull(),
  stage: text("stage").notNull().default("New Contact"),
  priority: text("priority").notNull().default("normal"),
  temperature: integer("temperature").notNull().default(3),
  relationshipValue: text("relationship_value").notNull(),
  ownerId: integer("owner_id").notNull(),
  nextAction: text("next_action"),
  nextFollowupDate: text("next_followup_date"),
  phone: text("phone"),
  email: text("email"),
  linkedinUrl: text("linkedin_url"),
  city: text("city"),
  source: text("source"),
  tags: text("tags"),
  estimatedValue: real("estimated_value"),
  notes: text("notes"),
  opportunityType: text("opportunity_type"),
  decisionRole: text("decision_role"),
  influenceLevel: text("influence_level"),
  stageUpdatedAt: timestamp("stage_updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true, updatedAt: true, stageUpdatedAt: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
