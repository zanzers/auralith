import { randomUUID } from "node:crypto";
import { ProjectService } from "../projects/project.service.js";
import { TaskRepository } from "./task.repository.js";
import { createTaskSchema, listTasksSchema, updateTaskSchema } from "./task.schema.js";
import type { CreateTaskInput, ListTasksInput, Task, UpdateTaskInput } from "./task.types.js";
import { AuralithDatabase } from "../../types/backendTypes.js";




export class ProjectNotFoundError extends Error {
    constructor(projectId: string) {
        super(`Project not found: ${projectId}`);
        this.name = "ProjectNotFoundError";
    }
}


export class TaskService {
    private readonly repository: TaskRepository;

    constructor( db: AuralithDatabase, private readonly projectService: ProjectService) {
        this.repository = new TaskRepository(db);
    }

    create(input: CreateTaskInput): Task { const validated = createTaskSchema.parse(input);

        const project = this.projectService.getById(validated.projectId);


        if (!project) throw new ProjectNotFoundError(validated.projectId);
        

        const now = new Date().toISOString();

        return this.repository.create({
            id: randomUUID(),
            projectId: validated.projectId,
            title: validated.title,
            description: validated.description ?? null,
            status: validated.status,
            priority: validated.priority,
            createdAt: now,
            updatedAt: now,
        });
    }

    list(filters: ListTasksInput = {}): Task[] { const validated = listTasksSchema.parse(filters);
        return this.repository.findMany(validated);
    }

    getById(id: string): Task | null { return this.repository.findById(id)}

    update(id: string,input: UpdateTaskInput): Task | null {

        const validated = updateTaskSchema.parse(input);
        const existing = this.repository.findById(id);

        if (!existing) return null;
        

        return this.repository.update(
            id,
            validated,
            new Date().toISOString()
        );
    }

    delete(id: string): boolean { return this.repository.delete(id)}
}