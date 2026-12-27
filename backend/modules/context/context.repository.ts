import { randomUUID } from "node:crypto";
import type { AuralithDatabase } from "../../types/backendTypes.js";
import type { ProjectNote, ProjectDecision, ProjectCheckpoint, CreateNoteRecord, NoteRow, CreateDecisionRecord, DecisionRow, CreateCheckpointRecord, CheckpointRow } from "./context.types.js";



export class ContextRepository {
    constructor(private readonly db: AuralithDatabase) {}

    projectExists(projectId: string): boolean { const result = this.db.prepare("SELECT 1 FROM projects WHERE id = ?").get(projectId);
    return result !== undefined;
    }


    createNote(input: CreateNoteRecord): ProjectNote {
        const id = randomUUID();

        this.db.prepare(` INSERT INTO project_notes ( id, project_id, title, content, category)VALUES (?, ?, ?, ?, ?)`)
            .run( id, input.projectId, input.title, input.content, input.category );

        return this.getNoteById(id)!;
    }

    getNoteById(id: string): ProjectNote | null { const row = this.db.prepare(` SELECT * FROM project_notes WHERE id = ?`).get(id) as NoteRow | undefined;
        return row ? row : null;
    }

    listNotes( projectId: string, limit = 50, offset = 0,): ProjectNote[] {
        return this.db.prepare(`
            SELECT * FROM project_notes
            WHERE project_id = ?
            ORDER BY updated_at DESC
            LIMIT ? OFFSET ?
            `).all(projectId, limit, offset) as ProjectNote[];
    }

    updateNote(id: string,input: Partial<CreateNoteRecord> ): ProjectNote | null {
        const existing = this.getNoteById(id);

        if (!existing) return null;

        const title = input.title ?? existing.title;
        const content = input.content ?? existing.content;
        const category = input.category ?? existing.category;

        this.db.prepare(`
            UPDATE project_notes
            SET title = ?, content = ?, category = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            `).run(title, content, category, id);

        return this.getNoteById(id);
    }

    deleteNote(id: string): boolean {
        return this.db.prepare(`
        DELETE FROM project_notes WHERE id = ?
        `).run(id).changes > 0;
    }



    createDecision(input: CreateDecisionRecord): ProjectDecision {
        const id = randomUUID();

        this.db.prepare(`
        INSERT INTO project_decisions (
            id, project_id, title, context, decision,
            rationale, alternatives, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
        id,
        input.projectId,
        input.title,
        input.context,
        input.decision,
        input.rationale,
        input.alternatives,
        input.status,
        );

        return this.getDecisionById(id)!;
    }

    getDecisionById(id: string): ProjectDecision | null {
        const row = this.db.prepare(`SELECT * FROM project_decisions WHERE id = ?`).get(id) as DecisionRow | undefined;
        return row ?? null;
    }

    listDecisions( projectId: string, limit = 50, offset = 0,): ProjectDecision[] {
        return this.db.prepare(`
            SELECT * FROM project_decisions
            WHERE project_id = ?
            ORDER BY updated_at DESC
            LIMIT ? OFFSET ?
            `).all(projectId, limit, offset) as ProjectDecision[];
    }

    updateDecision( id: string, input: Partial<CreateDecisionRecord>): ProjectDecision | null {
        const existing = this.getDecisionById(id);

        if (!existing) return null;

        this.db.prepare(`
        UPDATE project_decisions
        SET title = ?, context = ?, decision = ?,
            rationale = ?, alternatives = ?, status = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `).run(
            input.title ?? existing.title,
            input.context ?? existing.context,
            input.decision ?? existing.decision,
            input.rationale !== undefined ? input.rationale : existing.rationale,
            input.alternatives !== undefined ? input.alternatives : existing.alternatives,
            input.status ?? existing.status,
            id,
        );

        return this.getDecisionById(id);
    }

    deleteDecision(id: string): boolean {
        return this.db.prepare(`
        DELETE FROM project_decisions WHERE id = ?
        `).run(id).changes > 0;
    }

    createCheckpoint(input: CreateCheckpointRecord): ProjectCheckpoint {
        const id = randomUUID();

        this.db.prepare(`
        INSERT INTO project_checkpoints (
            id, project_id, title, description,
            commit_hash, metadata_json
        )
        VALUES (?, ?, ?, ?, ?, ?)
        `).run(
        id,
        input.projectId,
        input.title,
        input.description,
        input.commitHash,
        input.metadataJson,
        );

        return this.getCheckpointById(id)!;
    }

    getCheckpointById(id: string): ProjectCheckpoint | null {
        const row = this.db.prepare(`
        SELECT * FROM project_checkpoints WHERE id = ?
        `).get(id) as CheckpointRow | undefined;

        if (!row) return null;

        return {
        id: row.id,
        project_id: row.project_id,
        title: row.title,
        description: row.description,
        commit_hash: row.commit_hash,
        metadata: row.metadata_json
            ? JSON.parse(row.metadata_json) as Record<string, unknown>
            : null,
        created_at: row.created_at,
        };
    }

    listCheckpoints( projectId: string, limit = 50, offset = 0 ): ProjectCheckpoint[] {
        const rows = this.db.prepare(`
            SELECT * FROM project_checkpoints
            WHERE project_id = ?
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
            `).all(projectId, limit, offset) as CheckpointRow[];

            return rows.map((row) => ({
                id: row.id,
                project_id: row.project_id,
                title: row.title,
                description: row.description,
                commit_hash: row.commit_hash,
                metadata: row.metadata_json
                    ? JSON.parse(row.metadata_json) as Record<string, unknown>
                    : null,
                created_at: row.created_at,
                }));
    }

    deleteCheckpoint(id: string): boolean {
        return this.db.prepare(`DELETE FROM project_checkpoints WHERE id = ?`).run(id).changes > 0;
    }
}