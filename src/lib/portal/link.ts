import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";

/**
 * Links participants of the company's bookings to employees with the same name, so they show
 * up in the training history. Runs after every booking made while logged in, and on request.
 */
export async function linkParticipants(companyId: number) {
  const staff = await db.select().from(s.employees).where(eq(s.employees.companyId, companyId));
  const byName = new Map(staff.map((e) => [e.fullName.trim().toLowerCase(), e.id]));
  const rows = await db
    .select({ id: s.participants.id, name: s.participants.fullName })
    .from(s.participants)
    .innerJoin(s.bookings, eq(s.participants.bookingId, s.bookings.id))
    .where(and(eq(s.bookings.companyId, companyId), isNull(s.participants.employeeId)));
  for (const r of rows) {
    const employeeId = byName.get(r.name.trim().toLowerCase());
    if (employeeId) await db.update(s.participants).set({ employeeId }).where(eq(s.participants.id, r.id));
  }
}
