
export const SESSION_PROVIDERS = ["claude"] as const;

export type SessionProvider =
    (typeof SESSION_PROVIDERS)[number];

export const SESSION_STATUSES = [
    "created",
    "starting",
    "running",
    "paused",
    "completed",
    "failed",
    "cancelled",
] as const;

export type SessionStatus =
    (typeof SESSION_STATUSES)[number];

export const SESSION_EVENT_TYPES = [
    "created",
    "starting",
    "started",
    "resumed",
    "paused",
    "completed",
    "failed",
    "cancelled",
    "message",
    "tool_use",
    "tool_result",
    "error",
] as const;

export type SessionEventType =
    (typeof SESSION_EVENT_TYPES)[number];

export interface AiSession {
    id: string;
    project_id: string;
    provider: SessionProvider;
    title: string;
    status: SessionStatus;
    sdk_session_id: string | null;
    working_directory: string;
    model: string | null;
    permission_mode: string | null;
    error_message: string | null;
    metadata: Record<string, unknown> | null;
    started_at: string | null;
    ended_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface AiSessionEvent {
    id: string;
    session_id: string;
    event_type: SessionEventType;
    message: string;
    metadata: Record<string, unknown> | null;
    created_at: string;
}

export interface CreateSessionInput {
    projectId: string;
    title: string;
    workingDirectory: string;
    provider?: SessionProvider;
    model?: string | null;
    permissionMode?: string | null;
    metadata?: Record<string, unknown> | null;
}

export interface UpdateSessionInput {
    title?: string;
    status?: SessionStatus;
    sdkSessionId?: string | null;
    model?: string | null;
    permissionMode?: string | null;
    errorMessage?: string | null;
    metadata?: Record<string, unknown> | null;
}

export interface ListSessionsInput {
    projectId?: string;
    status?: SessionStatus;
    provider?: SessionProvider;
    limit?: number;
    offset?: number;
}

export interface CreateSessionEventInput {
    sessionId: string;
    eventType: SessionEventType;
    message: string;
    metadata?: Record<string, unknown> | null;
}

export interface ListSessionEventsInput {
    sessionId: string;
    eventType?: SessionEventType;
    limit?: number;
    offset?: number;
}





export interface SessionDatabaseRow extends Omit<AiSession, "metadata"> { metadata_json: string | null; }
export interface SessionEventDatabaseRow extends Omit<AiSessionEvent, "metadata"> { metadata_json: string | null;}

export interface CreateSessionRecord extends CreateSessionInput {
    id: string;
    createdAt: string;
    updatedAt: string;
}
export interface CreateSessionEventRecord extends CreateSessionEventInput {
    id: string;
    metadataJson: string | null;
    createdAt: string;
}
export interface UpdateSessionRecord extends UpdateSessionInput {
    startedAt?: string | null;
    endedAt?: string | null;
}




export interface CreateSessionRecord extends CreateSessionInput {
    id: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateSessionEventRecord extends CreateSessionEventInput {
    id: string;
    metadataJson: string | null;
    createdAt: string;
}

export interface UpdateSessionRecord extends UpdateSessionInput {
    startedAt?: string | null;
    endedAt?: string | null;
}
