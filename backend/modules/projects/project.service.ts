
import { randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { createProjectSchema, updateProjectSchema } from "./project.schema.js";
import { AuralithDatabase } from "../../types/backendTypes.js";
import { CreateProjectInput, Project, UpdateProjectInput } from "./projects.types.js";


export class ProjectService {

    constructor(private readonly db: AuralithDatabase) {}

    create(input: CreateProjectInput): Project {
        const validated = createProjectSchema.parse(input);
        const rootPath = resolve(validated.rootPath);

        if (!existsSync(rootPath) || !statSync(rootPath).isDirectory()) {
        throw new Error("The specified project directory does not exist.");
        }

        const existing = this.db
        .prepare("SELECT id FROM projects WHERE root_path = ?")
        .get(rootPath);

        if (existing) {
        throw new Error("This project is already registered.");
        }

        const project: Project = {
        id: randomUUID(),
        name: validated.name,
        root_path: rootPath,
        description: validated.description ?? null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        };

        this.db.prepare(`
        INSERT INTO projects (
            id, name, root_path, description, created_at, updated_at
        )
        VALUES (
            @id, @name, @root_path, @description, @created_at, @updated_at
        )
        `).run(project);

        return project;
    }

    list(): Project[] {
        return this.db.prepare(`
        SELECT * FROM projects
        ORDER BY updated_at DESC
        `).all() as Project[];
    }

    getById(id: string): Project | null {
        const project = this.db.prepare(`
        SELECT * FROM projects WHERE id = ?
        `).get(id) as Project | undefined;

        return project ?? null;
    }

    // UPDATE PROJECT =====================================================
    update(id: string, input: UpdateProjectInput): Project {
        
        const validated = updateProjectSchema.parse(input);
        const existing = this.getById(id);

        if (!existing) {
        throw new Error("Project not found.");
        }

        const updated: Project = {
        ...existing,
        name: validated.name ?? existing.name,
        description:
            validated.description === undefined
            ? existing.description
            : validated.description,
        updated_at: new Date().toISOString(),
        };

        this.db.prepare(`
        UPDATE projects
        SET name = @name,
            description = @description,
            updated_at = @updated_at
        WHERE id = @id
        `).run(updated);

        return updated;
    }

    delete(id: string): boolean {
        const result = this.db.prepare(`
        DELETE FROM projects WHERE id = ?
        `).run(id);

        return result.changes > 0;
    }
}