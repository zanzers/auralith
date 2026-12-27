import { z } from "zod";

import { ACTIVITY_EVENT_TYPES } from "./activity.types.js";

export const activityEventTypeSchema = z.enum(
  ACTIVITY_EVENT_TYPES
);

export const createActivitySchema = z.object({
  projectId: z.string().uuid().nullable().optional(),

  eventType: activityEventTypeSchema,

  message: z
    .string()
    .trim()
    .min(1, "Activity message is required.")
    .max(2000, "Activity message cannot exceed 2000 characters."),

  metadata: z
    .record(z.string(), z.unknown())
    .optional(),
});

export const listActivitySchema = z.object({
  projectId: z.string().uuid().optional(),

  eventType: activityEventTypeSchema.optional(),

  limit: z.number().int().min(1).max(100).default(50),

  offset: z.number().int().min(0).default(0),
});