export const ACTIVITY_EVENT_TYPES = [
  "project.created",
  "project.updated",
  "project.deleted",
  "task.created",
  "task.updated",
  "task.completed",
  "task.deleted",
  "git.commit",
  "ai.session.started",
  "ai.session.completed",
  "system.error",
] as const;

export type ActivityEventType =
  (typeof ACTIVITY_EVENT_TYPES)[number];

export type ActivityMetadata = Record<string, unknown>;

export interface ActivityLog {
  id: string;
  project_id: string | null;
  event_type: ActivityEventType;
  message: string;
  metadata: ActivityMetadata | null;
  created_at: string;
}

export interface CreateActivityInput {
  projectId?: string | null;
  eventType: ActivityEventType;
  message: string;
  metadata?: ActivityMetadata;
}

export interface CreateActivityRecord {
  id: string;
  projectId: string | null;
  eventType: ActivityEventType;
  message: string;
  metadataJson: string | null;
  createdAt: string;
}

export interface ListActivityInput {
  projectId?: string;
  eventType?: ActivityEventType;
  limit?: number;
  offset?: number;
}



export interface ActivityDatabaseRow {
  id: string;
  project_id: string | null;
  event_type: ActivityLog["event_type"];
  message: string;
  metadata_json: string | null;
  created_at: string;
}