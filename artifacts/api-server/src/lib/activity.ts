import { db, activitiesTable } from "@workspace/db";

export async function logActivity(
  leadId: number,
  type: string,
  description: string,
  createdById: number,
  metadata?: string
): Promise<void> {
  await db.insert(activitiesTable).values({
    leadId,
    type,
    description,
    metadata: metadata ?? null,
    createdById,
  });
}
