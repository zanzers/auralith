
import type { AuralithDatabase } from "../../types/backendTypes.js";
import type { AiSession, AiSessionEvent, ListSessionsInput, ListSessionEventsInput, CreateSessionRecord, SessionDatabaseRow, UpdateSessionRecord, CreateSessionEventRecord, SessionEventDatabaseRow } from "./session.types.js";



export class SessionRepository {

    constructor(private readonly db: AuralithDatabase) {}

    projectExists(projectId: string): boolean { const result = this.db.prepare("SELECT 1 FROM projects WHERE id = ?").get(projectId);

        return result !== undefined;
    }

    create(input: CreateSessionRecord): AiSession {

        let metadataJson: string | null = null;
        if (input.metadata !== undefined && input.metadata !== null) metadataJson = JSON.stringify(input.metadata); 


        this.db.prepare(`
            INSERT INTO ai_sessions (
                id,
                project_id,
                provider,
                title,
                status,
                working_directory,
                model,
                permission_mode,
                metadata_json,
                created_at,
                updated_at
            )
            VALUES (
                @id,
                @projectId,
                @provider,
                @title,
                'created',
                @workingDirectory,
                @model,
                @permissionMode,
                @metadataJson,
                @createdAt,
                @updatedAt
            )
        `).run({
            id: input.id,
            projectId: input.projectId,
            provider: input.provider ?? "claude",
            title: input.title,
            workingDirectory: input.workingDirectory,
            model: input.model ?? null,
            permissionMode: input.permissionMode ?? null,
            metadataJson,
            createdAt: input.createdAt,
            updatedAt: input.updatedAt,
        });

        const session = this.findById(input.id);

        if (!session)  throw new Error("Failed to retrieve created session.");
        

        return session;
    }

    findById(id: string): AiSession | null {
        const row = this.db.prepare(` SELECT * FROM ai_sessions WHERE id = ? `).get(id) as SessionDatabaseRow | undefined;
        return row ? this.mapSessionRow(row) : null;
    }

    findMany(filters: ListSessionsInput = {}): AiSession[] {
        const conditions: string[] = [];
        const parameters: Record<string, string | number> = {};

        if (filters.projectId) { conditions.push("project_id = @projectId"); parameters.projectId = filters.projectId; }
        if (filters.status) {conditions.push("status = @status");parameters.status = filters.status;}
        if (filters.provider) { conditions.push("provider = @provider"); parameters.provider = filters.provider;}



        const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

        parameters.limit = filters.limit ?? 50;
        parameters.offset = filters.offset ?? 0;

        const rows = this.db.prepare(`
            SELECT *
            FROM ai_sessions
            ${whereClause}
            ORDER BY updated_at DESC, created_at DESC
            LIMIT @limit
            OFFSET @offset
        `).all(parameters) as SessionDatabaseRow[];

        return rows.map((row) => this.mapSessionRow(row));
    }

    update( id: string, input: UpdateSessionRecord, updatedAt: string ): AiSession | null {

        const assignments: string[] = [];
        const parameters: Record<string, unknown> = { id, updatedAt };

        if (input.title !== undefined) { assignments.push("title = @title"); parameters.title = input.title;}
        if (input.status !== undefined) { assignments.push("status = @status"); parameters.status = input.status;}
        if (input.sdkSessionId !== undefined) { assignments.push("sdk_session_id = @sdkSessionId"); parameters.sdkSessionId = input.sdkSessionId;}
        if (input.model !== undefined) { assignments.push("model = @model"); parameters.model = input.model;}
        if (input.permissionMode !== undefined) { assignments.push("permission_mode = @permissionMode"); parameters.permissionMode = input.permissionMode;}
        if (input.errorMessage !== undefined) { assignments.push("error_message = @errorMessage"); parameters.errorMessage = input.errorMessage;}

        if (input.metadata !== undefined) { assignments.push("metadata_json = @metadataJson"); parameters.metadataJson =
                input.metadata === null ? null : JSON.stringify(input.metadata);
        }

        if (input.startedAt !== undefined) { assignments.push("started_at = @startedAt"); parameters.startedAt = input.startedAt;}
        if (input.endedAt !== undefined) { assignments.push("ended_at = @endedAt"); parameters.endedAt = input.endedAt;}
        if (assignments.length === 0) { return this.findById(id); }



        assignments.push("updated_at = @updatedAt");
        this.db.prepare(` UPDATE ai_sessions SET ${assignments.join(", ")} WHERE id = @id`).run(parameters);

        return this.findById(id);
    }

    updateWithEvent(id:string, input: UpdateSessionRecord, updatedAt: string, event: CreateSessionEventRecord): AiSession | null {

        const transaction = this.db.transaction(() => {
            const updated = this.update(id, input, updatedAt);

            if(!updated) return null;
            
            this.insertEvent(event);
            return this.findById(id);
        });

        return transaction();
    }

    delete(id: string): boolean {
        const result = this.db.prepare(`  DELETE FROM ai_sessions  WHERE id = ?`).run(id);
        return result.changes > 0;
    }

    count(filters: Omit<ListSessionsInput, "limit" | "offset"> = {}): number {

        const conditions: string[] = [];
        const parameters: Record<string, string> = {};

        if (filters.projectId) { conditions.push("project_id = @projectId"); parameters.projectId = filters.projectId;}
        if (filters.status) { conditions.push("status = @status"); parameters.status = filters.status;}
        if (filters.provider) { conditions.push("provider = @provider"); parameters.provider = filters.provider;}

        const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const result = this.db.prepare(` SELECT COUNT(*) AS total FROM ai_sessions ${whereClause}`).get(parameters) as { total: number };

        return result.total;
    }

    createEvent(input: CreateSessionEventRecord): AiSessionEvent {
        
        this.insertEvent(input);

        const event = this.findEventById(input.id);

        if(!event) throw new Error ("failed to retrieve created session event.");

        return event;
    }

    createWithEvent(input: CreateSessionRecord, event: CreateSessionEventRecord) : AiSession {
        
        const transaction = this.db.transaction(() => {
            this.create(input);
            this.insertEvent(event);

            const session = this.findById(input.id);

            if(!session) throw new Error("Failed to retrieve created session");

            return session;
        });
        return transaction();
    }


    findEventById(id: string): AiSessionEvent | null {
        const row = this.db.prepare(` SELECT * FROM ai_session_events WHERE id = ? `).get(id) as SessionEventDatabaseRow | undefined;
        return row ? this.mapEventRow(row) : null;
    }

    findEvents(filters: ListSessionEventsInput): AiSessionEvent[] {

        const conditions = ["session_id = @sessionId"];
        const parameters: Record<string, string | number> = { sessionId: filters.sessionId, limit: filters.limit ?? 50, offset: filters.offset ?? 0,};


        if (filters.eventType) { conditions.push("event_type = @eventType"); parameters.eventType = filters.eventType;}

        const rows = this.db.prepare(`
            SELECT *
            FROM ai_session_events
            WHERE ${conditions.join(" AND ")}
            ORDER BY created_at DESC, id DESC
            LIMIT @limit
            OFFSET @offset
        `).all(parameters) as SessionEventDatabaseRow[];

        return rows.map((row) => this.mapEventRow(row));
    }

    countEvents( filters: Pick<ListSessionEventsInput, "sessionId" | "eventType">,): number {

        const conditions = ["session_id = @sessionId"];
        const parameters: Record<string, string> = { sessionId: filters.sessionId,};


        if (filters.eventType) { conditions.push("event_type = @eventType"); parameters.eventType = filters.eventType;}

        const result = this.db.prepare(`
            SELECT COUNT(*) AS total
            FROM ai_session_events
            WHERE ${conditions.join(" AND ")}
        `).get(parameters) as { total: number };

        return result.total;
    }

    private mapSessionRow(row: SessionDatabaseRow): AiSession {
        let metadata: AiSession["metadata"] = null;

        if (row.metadata_json !== null) {
            try {
                metadata = JSON.parse(row.metadata_json) as AiSession["metadata"];
            } catch {
                throw new Error(
                    `Invalid session metadata JSON for record ${row.id}.`,
                );
            }
        }

        const { metadata_json: _metadataJson, ...session } = row;

        return {
            ...session,
            metadata,
        };
    }

    private mapEventRow(row: SessionEventDatabaseRow): AiSessionEvent {
        let metadata: AiSessionEvent["metadata"] = null;

        if (row.metadata_json !== null) {
            try {
                metadata = JSON.parse(row.metadata_json) as AiSessionEvent["metadata"];
            } catch {
                throw new Error(
                    `Invalid session event metadata JSON for record ${row.id}.`,
                );
            }
        }

        const { metadata_json: _metadataJson, ...event } = row;

        return {
            ...event,
            metadata,
        };
    }

    private insertEvent(input: CreateSessionEventRecord): void {
        this.db.prepare(`
            INSERT INTO ai_session_events (
                id,
                session_id,
                event_type,
                message,
                metadata_json,
                created_at
            )
            VALUES (
                @id,
                @sessionId,
                @eventType,
                @message,
                @metadataJson,
                @createdAt
            )
        `).run({
            id: input.id,
            sessionId: input.sessionId,
            eventType: input.eventType,
            message: input.message,
            metadataJson: input.metadataJson,
            createdAt: input.createdAt,
        });
    }
}


