import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const commitmentsTable = pgTable("commitments", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull(),
  description: text("description").notNull(),
  dueDate: text("due_date"),
  status: text("status").notNull().default("pending"),
  createdById: integer("created_by_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCommitmentSchema = createInsertSchema(commitmentsTable).omit({ id: true, createdAt: true });
export type InsertCommitment = z.infer<typeof insertCommitmentSchema>;
export type Commitment = typeof commitmentsTable.$inferSelect;
