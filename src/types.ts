import { z } from "zod";

// RRULE basics we need for Phase 1
export const RRuleSchema = z.object({
  freq: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
  byweekday: z.array(z.enum(["MO","TU","WE","TH","FR","SA","SU"])).optional(),
  interval: z.number().int().positive().default(1),
  until: z.string().date().optional(),   // YYYY-MM-DD
  count: z.number().int().positive().optional()
});

export const SeriesSchema = z.object({
  id: z.string().optional(), // may be assigned by Base44 after save
  householdId: z.string(),
  studentId: z.string(),
  subjectId: z.string(),
  title: z.string(),
  description: z.string().optional().default(""),
  startDate: z.string().date(), // YYYY-MM-DD
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(), // HH:mm
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  timezone: z.string().default("America/Los_Angeles"),
  rrule: RRuleSchema,
  exceptions: z.array(z.string().date()).optional().default([]) // ISO dates
});

export type Series = z.infer<typeof SeriesSchema>;

export const PreviewRequestSchema = z.object({
  series: SeriesSchema,
  count: z.number().int().positive().max(50).optional().default(6)
});

export const OccurrenceWindowSchema = z.object({
  from: z.string().date(), // YYYY-MM-DD
  to: z.string().date()    // YYYY-MM-DD
});

export const OccurrencesListRequestSchema = z.object({
  series: z.array(SeriesSchema),
  window: OccurrenceWindowSchema
});

export const CompleteRequestSchema = z.object({
  seriesId: z.string().optional(),
  series: SeriesSchema.optional(), // if seriesId not yet assigned, client can pass series object
  occurrenceDate: z.string().date(), // YYYY-MM-DD
  completedAt: z.string().datetime().optional() // ISO
});
