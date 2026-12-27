
import { AuralithDatabase } from "../../types/backendTypes.js";
import type { ActivityDatabaseRow, ActivityLog, CreateActivityRecord, ListActivityInput,} from "./activity.types.js";


export class ActivityRepository {

    constructor(private readonly db: AuralithDatabase) {}

    projectExists(projectId: string): boolean {
        const result = this.db
        .prepare("SELECT 1 FROM projects WHERE id = ?")
        .get(projectId);

        return result !== undefined;
    }

    create(input: CreateActivityRecord): ActivityLog {
        this.db.prepare(`
        INSERT INTO activity_logs (
            id,
            project_id,
            event_type,
            message,
            metadata_json,
            created_at
        )
        VALUES (
            @id,
            @projectId,
            @eventType,
            @message,
            @metadataJson,
            @createdAt
        )
        `).run(input);

        const activity = this.findById(input.id);

        if (!activity) {
        throw new Error("Failed to retrieve created activity.");
        }

        return activity;
    }

    findById(id: string): ActivityLog | null {
        const row = this.db
        .prepare(`
            SELECT *
            FROM activity_logs
            WHERE id = ?
        `)
        .get(id) as ActivityDatabaseRow | undefined;

        return row ? this.mapRow(row) : null;
    }

    findMany(filters: ListActivityInput = {}): ActivityLog[] {
        const conditions: string[] = [];
        const parameters: Record<string, string | number> = {};

        if (filters.projectId) {
        conditions.push("project_id = @projectId");
        parameters.projectId = filters.projectId;
        }

        if (filters.eventType) {
        conditions.push("event_type = @eventType");
        parameters.eventType = filters.eventType;
        }

        const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

        parameters.limit = filters.limit ?? 50;
        parameters.offset = filters.offset ?? 0;

        const rows = this.db.prepare(`
        SELECT *
        FROM activity_logs
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT @limit
        OFFSET @offset
        `).all(parameters) as ActivityDatabaseRow[];

        return rows.map((row) => this.mapRow(row));
    }

    count(filters: Omit<ListActivityInput, "limit" | "offset"> = {}): number {
        const conditions: string[] = [];
        const parameters: Record<string, string> = {};

        if (filters.projectId) {
        conditions.push("project_id = @projectId");
        parameters.projectId = filters.projectId;
        }

        if (filters.eventType) {
        conditions.push("event_type = @eventType");
        parameters.eventType = filters.eventType;
        }

        const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

        const result = this.db.prepare(`
        SELECT COUNT(*) AS total
        FROM activity_logs
        ${whereClause}
        `).get(parameters) as { total: number };

        return result.total;
    }

    private mapRow(row: ActivityDatabaseRow): ActivityLog {
        let metadata: ActivityLog["metadata"] = null;

        if (row.metadata_json !== null) {
        try {
            metadata = JSON.parse(row.metadata_json) as ActivityLog["metadata"];
        } catch {
            throw new Error(
            `Invalid activity metadata JSON for record ${row.id}.`
            );
        }
        }

        return {
        id: row.id,
        project_id: row.project_id,
        event_type: row.event_type,
        message: row.message,
        metadata,
        created_at: row.created_at,
        };
    }
}