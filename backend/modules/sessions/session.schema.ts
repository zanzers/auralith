
import { z } from "zod";
import { SESSION_PROVIDERS, SESSION_STATUSES, SESSION_EVENT_TYPES } from "./session.types.js";


const metadataSchema = z.record(z.string(), z.unknown()).nullable();

export const createSessionSchema = z.object({
    projectId: z.string().uuid(),
    title: z.string().trim().min(1).max(150),
    workingDirectory: z.string().trim().min(1).max(1000),
    provider: z.enum(SESSION_PROVIDERS).default("claude"),
    model: z.string().trim().min(1).max(100).nullable().optional(),
    permissionMode: z.string().trim().min(1).max(100).nullable().optional(),
    metadata: metadataSchema.optional(),
});

export const updateSessionSchema = z.object({
    title: z.string().trim().min(1).max(150).optional(),
    status: z.enum(SESSION_STATUSES).optional(),
    sdkSessionId: z.string().trim().min(1).max(255).nullable().optional(),
    model: z.string().trim().min(1).max(100).nullable().optional(),
    permissionMode: z.string().trim().min(1).max(100).nullable().optional(),
    errorMessage: z.string().max(5000).nullable().optional(),
    metadata: metadataSchema.optional(),
}).refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided." }
);

export const listSessionsSchema = z.object({
    projectId: z.string().uuid().optional(),
    status: z.enum(SESSION_STATUSES).optional(),
    provider: z.enum(SESSION_PROVIDERS).optional(),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0),
});

export const createSessionEventSchema = z.object({
    sessionId: z.string().uuid(),
    eventType: z.enum(SESSION_EVENT_TYPES),
    message: z.string().trim().min(1).max(5000),
    metadata: metadataSchema.optional(),
});

export const listSessionEventsSchema = z.object({
    sessionId: z.string().uuid(),
    eventType: z.enum(SESSION_EVENT_TYPES).optional(),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0),
});
