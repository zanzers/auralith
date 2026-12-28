import { randomUUID } from "node:crypto";
import { SessionRepository } from "./session.repository.js";
import {createSessionSchema,updateSessionSchema,listSessionsSchema,createSessionEventSchema,listSessionEventsSchema,} from "./session.schema.js";
import type { AiSession, AiSessionEvent, CreateSessionInput, UpdateSessionInput, ListSessionsInput, CreateSessionEventInput, ListSessionEventsInput, SessionStatus,} from "./session.types.js";



export class SessionProjectNotFoundError extends Error {
    constructor(projectId: string) {  super(`Project not found: ${projectId}`);  this.name = "SessionProjectNotFoundError";}
}


export class SessionNotFoundError extends Error {
    constructor(sessionId: string) {
        super(`Session not found: ${sessionId}`);
        this.name = "SessionNotFoundError";
    }
}

export class InvalidSessionTransitionError extends Error {
    constructor(from: SessionStatus, to: SessionStatus) {
        super(`Invalid session transition: ${from} -> ${to}`);
        this.name = "InvalidSessionTransitionError";
    }
}

const ALLOWED_TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
    created: ["starting", "cancelled"],
    starting: ["running", "failed", "cancelled"],
    running: ["paused", "completed", "failed", "cancelled"],
    paused: ["running", "cancelled"],
    completed: [],
    failed: [],
    cancelled: [],
};


export class SessionService {
    constructor(private readonly repository: SessionRepository) {}

    create(input: CreateSessionInput): AiSession {
        const validated = createSessionSchema.parse(input);

        if (!this.repository.projectExists(validated.projectId)) throw new SessionProjectNotFoundError(validated.projectId);
        
        const now = new Date().toISOString();
        const sessionId = randomUUID();

        return this.repository.createWithEvent(
            {
                id: sessionId,
                ...validated,
                createdAt: now,
                updatedAt: now,
            },
            {
                id: randomUUID(),
                sessionId, 
                eventType: "created",
                message: "AI session created.",
                metadataJson: null,
                createdAt: now,
            },
        );

    }

    list(filters: ListSessionsInput = {}): AiSession[] {
        const validated = listSessionsSchema.parse(filters);
        return this.repository.findMany(validated);
    }

    getById(id: string): AiSession | null {
        return this.repository.findById(id);
    }

    update(id: string, input: UpdateSessionInput): AiSession {
        const validated = updateSessionSchema.parse(input);

        const existing = this.repository.findById(id);

        if (!existing) {
            throw new SessionNotFoundError(id);
        }

        const statusChanged =
            validated.status !== undefined &&
            validated.status !== existing.status;

        if (statusChanged) {
            this.assertTransition(existing.status, validated.status!);
        }

        const now = new Date().toISOString();

        const updateData = {
            ...validated,
            ...(validated.status === "running" && !existing.started_at
                ? { startedAt: now }
                : {}),
            ...(validated.status &&
                ["completed", "failed", "cancelled"].includes(validated.status)
                ? { endedAt: now }
                : {}),
        };

        if (statusChanged) {
            const eventType =
                validated.status === "running"
                    ? existing.status === "paused"
                        ? "resumed"
                        : "started"
                    : validated.status!;

            const updated = this.repository.updateWithEvent(
                id,
                updateData,
                now,
                {
                    id: randomUUID(),
                    sessionId: id,
                    eventType,
                    message: `Session status changed from ${existing.status} to ${validated.status}.`,
                    metadataJson: null,
                    createdAt: now,
                },
            );

            if (!updated) {
                throw new SessionNotFoundError(id);
            }

            return updated;
        }

        const updated = this.repository.update(id, updateData, now);

        if (!updated) {
            throw new SessionNotFoundError(id);
        }

        return updated;
    }

    delete(id: string): boolean {
        return this.repository.delete(id);
    }

    record(input: CreateSessionEventInput): AiSessionEvent {
        const validated = createSessionEventSchema.parse(input);

        if (!this.repository.findById(validated.sessionId)) {
            throw new SessionNotFoundError(validated.sessionId);
        }

        let metadataJson: string | null = null;

        if (validated.metadata !== undefined && validated.metadata !== null) {
            try {
                metadataJson = JSON.stringify(validated.metadata);

                if (metadataJson === undefined) {
                    throw new Error("Metadata serialization failed.");
                }
            } catch {
                throw new Error(
                    "Session event metadata must contain JSON-serializable values.",
                );
            }
        }

        return this.repository.createEvent({
            id: randomUUID(),
            ...validated,
            metadataJson,
            createdAt: new Date().toISOString(),
        });
    }

    listEvents(filters: ListSessionEventsInput): AiSessionEvent[] {
        const validated = listSessionEventsSchema.parse(filters);

        if (!this.repository.findById(validated.sessionId)) {
            throw new SessionNotFoundError(validated.sessionId);
        }

        return this.repository.findEvents(validated);
    }

    count(filters: Omit<ListSessionsInput, "limit" | "offset"> = {}): number {
        const validated = listSessionsSchema
            .omit({ limit: true, offset: true })
            .parse(filters);

        return this.repository.count(validated);
    }

    countEvents(
        filters: Pick<ListSessionEventsInput, "sessionId" | "eventType">,
    ): number {
        const validated = listSessionEventsSchema
            .omit({ limit: true, offset: true })
            .parse(filters);

        if (!this.repository.findById(validated.sessionId)) {
            throw new SessionNotFoundError(validated.sessionId);
        }

        return this.repository.countEvents(validated);
    }

    private assertTransition(
        current: SessionStatus,
        next: SessionStatus,
    ): void {
        if (!ALLOWED_TRANSITIONS[current].includes(next)) {
            throw new InvalidSessionTransitionError(current, next);
        }
    }
}
