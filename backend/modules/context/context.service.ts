import { ContextRepository } from "./context.repository.js";
import type { ProjectNote, ProjectDecision, ProjectCheckpoint, CreateNoteInput, UpdateNoteInput, CreateDecisionInput, UpdateDecisionInput, CreateCheckpointInput, ListContextInput } from "./context.types.js";
import { createNoteSchema, updateNoteSchema, createDecisionSchema, updateDecisionSchema, createCheckpointSchema, listContextSchema } from "./context.schema.js";



export class ContextProjectNotFoundError extends Error {

    constructor(projectId: string) {
        super(`Project not found: ${projectId}`);
        this.name = "ContextProjectNotFoundError";
    }
}

export class ContextSerializationError extends Error {
    constructor() {
        super("Checkpoint metadata could not be serialized.");
        this.name = "ContextSerializationError";
    }
}


export class ContextService {
    constructor(
        private readonly repository: ContextRepository,
    ) {}

    private ensureProjectExists(projectId: string): void {
        if (!this.repository.projectExists(projectId)) {
        throw new ContextProjectNotFoundError(projectId);
        }
    }

    // NOTES

    createNote(input: CreateNoteInput): ProjectNote {
        const data = createNoteSchema.parse(input);

        this.ensureProjectExists(data.projectId);

        return this.repository.createNote({
        projectId: data.projectId,
        title: data.title,
        content: data.content,
        category: data.category,
        });
    }

    getNoteById(id: string): ProjectNote | null {
        return this.repository.getNoteById(id);
    }

    listNotes(input: ListContextInput): ProjectNote[] {
        const data = listContextSchema.parse(input);

        this.ensureProjectExists(data.projectId);

        return this.repository.listNotes(
        data.projectId,
        data.limit,
        data.offset,
        );
    }

    updateNote(id: string, input: UpdateNoteInput): ProjectNote | null {
        const data = updateNoteSchema.parse(input);

        return this.repository.updateNote(id, data);
    }

    deleteNote(id: string): boolean {
        return this.repository.deleteNote(id);
    }

    // DECISIONS

    createDecision(input: CreateDecisionInput): ProjectDecision {
        const data = createDecisionSchema.parse(input);

        this.ensureProjectExists(data.projectId);

        return this.repository.createDecision({
        projectId: data.projectId,
        title: data.title,
        context: data.context,
        decision: data.decision,
        rationale: data.rationale ?? null,
        alternatives: data.alternatives ?? null,
        status: data.status,
        });
    }

    getDecisionById(id: string): ProjectDecision | null {
        return this.repository.getDecisionById(id);
    }

    listDecisions(input: ListContextInput): ProjectDecision[] {
        const data = listContextSchema.parse(input);

        this.ensureProjectExists(data.projectId);

        return this.repository.listDecisions(
        data.projectId,
        data.limit,
        data.offset,
        );
    }

    updateDecision(
        id: string,
        input: UpdateDecisionInput,
    ): ProjectDecision | null {
        const data = updateDecisionSchema.parse(input);

        return this.repository.updateDecision(id, data);
    }

    deleteDecision(id: string): boolean {
        return this.repository.deleteDecision(id);
    }

    // CHECKPOINTS

    createCheckpoint(input: CreateCheckpointInput): ProjectCheckpoint {
        const data = createCheckpointSchema.parse(input);

        this.ensureProjectExists(data.projectId);

        let metadataJson: string | null = null;

        if (data.metadata !== undefined && data.metadata !== null) {
        try {
            metadataJson = JSON.stringify(data.metadata);

            if (metadataJson === undefined) {
            throw new Error("Metadata serialization returned undefined.");
            }
        } catch {
            throw new ContextSerializationError();
        }
        }

        return this.repository.createCheckpoint({
        projectId: data.projectId,
        title: data.title,
        description: data.description ?? null,
        commitHash: data.commitHash ?? null,
        metadataJson,
        });
    }

    getCheckpointById(id: string): ProjectCheckpoint | null {
        return this.repository.getCheckpointById(id);
    }

    listCheckpoints(input: ListContextInput): ProjectCheckpoint[] {
        const data = listContextSchema.parse(input);

        this.ensureProjectExists(data.projectId);

        return this.repository.listCheckpoints(
        data.projectId,
        data.limit,
        data.offset,
        );
    }

    deleteCheckpoint(id: string): boolean {
        return this.repository.deleteCheckpoint(id);
    }
}