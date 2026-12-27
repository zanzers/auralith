
import { AuralithDatabase } from "../../types/backendTypes.js";
import type { CreateTaskRecord, ListTasksInput, Task, UpdateTaskInput } from "./task.types.js";


export class TaskRepository {

    constructor(private readonly db: AuralithDatabase) {}

    create(input: CreateTaskRecord): Task {
        
        const statement = this.db.prepare(`
        INSERT INTO tasks (
            id,
            project_id,
            title,
            description,
            status,
            priority,
            created_at,
            updated_at
        )
        VALUES (
            @id,
            @projectId,
            @title,
            @description,
            @status,
            @priority,
            @createdAt,
            @updatedAt
        )
        `);

        statement.run(input);

        const task = this.findById(input.id);

        if (!task) {
        throw new Error("Failed to retrieve created task.");
        }

        return task;
    }

    findById(id: string): Task | null {
        const task = this.db
        .prepare("SELECT * FROM tasks WHERE id = ?")
        .get(id) as Task | undefined;

        return task ?? null;
    }

    findMany(filters: ListTasksInput = {}): Task[] {
        const conditions: string[] = [];
        const parameters: Record<string, string> = {};

        if (filters.projectId) {
        conditions.push("project_id = @projectId");
        parameters.projectId = filters.projectId;
        }

        if (filters.status) {
        conditions.push("status = @status");
        parameters.status = filters.status;
        }

        if (filters.priority) {
        conditions.push("priority = @priority");
        parameters.priority = filters.priority;
        }

        const whereClause =
        conditions.length > 0
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const query = `
        SELECT *
        FROM tasks
        ${whereClause}
        ORDER BY updated_at DESC, created_at DESC
        `;

        return this.db
        .prepare(query)
        .all(parameters) as Task[];
    }

    update(
        id: string,
        input: UpdateTaskInput,
        updatedAt: string
    ): Task | null {
        const assignments: string[] = [];
        const parameters: Record<string, string | null> = {
        id,
        updatedAt,
        };

        if (input.title !== undefined) {
        assignments.push("title = @title");
        parameters.title = input.title;
        }

        if (input.description !== undefined) {
        assignments.push("description = @description");
        parameters.description = input.description;
        }

        if (input.status !== undefined) {
        assignments.push("status = @status");
        parameters.status = input.status;
        }

        if (input.priority !== undefined) {
        assignments.push("priority = @priority");
        parameters.priority = input.priority;
        }

        if (assignments.length === 0) {
        return this.findById(id);
        }

        assignments.push("updated_at = @updatedAt");

        this.db
        .prepare(`
            UPDATE tasks
            SET ${assignments.join(", ")}
            WHERE id = @id
        `)
        .run(parameters);

        return this.findById(id);
    }

    delete(id: string): boolean {
        const result = this.db
        .prepare("DELETE FROM tasks WHERE id = ?")
        .run(id);

        return result.changes > 0;
    }
}