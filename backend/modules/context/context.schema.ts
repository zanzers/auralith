import { z } from "zod";
import { NOTE_CATEGORIES, DECISION_STATUSES } from "./context.types.js";


export const createNoteSchema = z.object({
    
  projectId: z.string().uuid(),
  title: z.string().trim().min(1).max(150),
  content: z.string().trim().min(1).max(10000),
  category: z.enum(NOTE_CATEGORIES).default("general"),
});

export const updateNoteSchema = z.object({

  title: z.string().trim().min(1).max(150).optional(),
  content: z.string().trim().min(1).max(10000).optional(),
  category: z.enum(NOTE_CATEGORIES).optional(),
  }).refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided." },
);

export const createDecisionSchema = z.object({    
  projectId: z.string().uuid(),
  title: z.string().trim().min(1).max(150),
  context: z.string().trim().min(1).max(5000),
  decision: z.string().trim().min(1).max(5000),
  rationale: z.string().trim().max(5000).nullable().optional(),
  alternatives: z.string().trim().max(5000).nullable().optional(),
  status: z.enum(DECISION_STATUSES).default("accepted"),
});

export const updateDecisionSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  context: z.string().trim().min(1).max(5000).optional(),
  decision: z.string().trim().min(1).max(5000).optional(),
  rationale: z.string().trim().max(5000).nullable().optional(),
  alternatives: z.string().trim().max(5000).nullable().optional(),
  status: z.enum(DECISION_STATUSES).optional(),
  }).refine(
     (data) => Object.keys(data).length > 0,
     { message: "At least one field must be provided." },
);

export const createCheckpointSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(1).max(150),
  description: z.string().trim().max(5000).nullable().optional(),
  commitHash: z.string().trim().min(1).max(64).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});

export const listContextSchema = z.object({
  projectId: z.string().uuid(),
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});


export const buildContextSchema = z.object({
    projectId: z.string().uuid(),
    includeNotes: z.boolean().default(true),
    includeDecisions: z.boolean().default(true),
    includeTasks: z.boolean().default(true),
    includeRecentActivity: z.boolean().default(true),
    includeCheckpoints: z.boolean().default(true),

    limit: z.number().int().min(1).max(100).default(50),
});