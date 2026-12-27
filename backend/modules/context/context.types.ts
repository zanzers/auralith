import z from "zod";
import { ActivityLog } from "../activity/activity.types";
import { Project } from "../projects/projects.types";
import { Task } from "../tasks/task.types";
import { buildContextSchema } from "./context.schema";

export const NOTE_CATEGORIES = [
  "general",
  "technical",
  "progress",
  "issue",
] as const;

export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export const DECISION_STATUSES = [
  "proposed",
  "accepted",
  "superseded",
  "rejected",
] as const;

export type DecisionStatus = (typeof DECISION_STATUSES)[number];

export interface ProjectNote {
  id: string;
  project_id: string;
  title: string;
  content: string;
  category: NoteCategory;
  created_at: string;
  updated_at: string;
}

export interface ProjectDecision {
  id: string;
  project_id: string;
  title: string;
  context: string;
  decision: string;
  rationale: string | null;
  alternatives: string | null;
  status: DecisionStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectCheckpoint {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  commit_hash: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface CreateNoteInput {
  projectId: string;
  title: string;
  content: string;
  category?: NoteCategory;
}

export interface UpdateNoteInput {
  title?: string;
  content?: string;
  category?: NoteCategory;
}

export interface CreateDecisionInput {
  projectId: string;
  title: string;
  context: string;
  decision: string;
  rationale?: string | null;
  alternatives?: string | null;
  status?: DecisionStatus;
}

export interface UpdateDecisionInput {
  title?: string;
  context?: string;
  decision?: string;
  rationale?: string | null;
  alternatives?: string | null;
  status?: DecisionStatus;
}

export interface CreateCheckpointInput {
  projectId: string;
  title: string;
  description?: string | null;
  commitHash?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface ListContextInput {
  projectId: string;
  limit?: number;
  offset?: number;
}



export interface CreateNoteRecord {
  projectId: string;
  title: string;
  content: string;
  category: string;
}

export interface CreateDecisionRecord {
  projectId: string;
  title: string;
  context: string;
  decision: string;
  rationale: string | null;
  alternatives: string | null;
  status: string;
}

export interface CreateCheckpointRecord {
  projectId: string;
  title: string;
  description: string | null;
  commitHash: string | null;
  metadataJson: string | null;
}

export interface NoteRow {
  id: string;
  project_id: string;
  title: string;
  content: string;
  category: ProjectNote["category"];
  created_at: string;
  updated_at: string;
}

export interface DecisionRow {
  id: string;
  project_id: string;
  title: string;
  context: string;
  decision: string;
  rationale: string | null;
  alternatives: string | null;
  status: ProjectDecision["status"];
  created_at: string;
  updated_at: string;
}

export interface CheckpointRow {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  commit_hash: string | null;
  metadata_json: string | null;
  created_at: string;
}


export interface BuildContextOptions {
  projectId: string;
  includeNotes?: boolean;
  includeDecisions?: boolean;
  includeTasks?: boolean;
  includeRecentActivity?: boolean;
  includeCheckpoints?: boolean;
  limit?: number;
}

export interface ProjectContext {
  generatedAt: string;
  project: Project;
  notes: ProjectNote[];
  decisions: ProjectDecision[];
  tasks: Task[];
  recentActivity: ActivityLog[];
  checkpoints: ProjectCheckpoint[];
}


export interface ProjectContext {
    generatedAt: string;
    project: Project;
    notes: ProjectNote[];
    decisions: ProjectDecision[];
    tasks: Task[];
    recentActivity: ActivityLog[];
    checkpoints: ProjectCheckpoint[];
}





export type BuildContextOptionsType = z.input<typeof buildContextSchema>;
export class ProjectContextNotFoundError extends Error { constructor(projectId: string) { super(`Cannot build context. Project not found: ${projectId}`); this.name = "ProjectContextNotFoundError"; }}
