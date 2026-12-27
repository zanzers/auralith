import { randomUUID } from "node:crypto";
import { ActivityRepository } from "./activity.repository.js";
import { createActivitySchema, listActivitySchema } from "./activity.schema.js";
import type { ActivityLog, CreateActivityInput, ListActivityInput } from "./activity.types.js";
import { AuralithDatabase } from "../../types/backendTypes.js";



export class ActivityProjectNotFoundError extends Error {

    constructor(projectId: string) {
        super(`Project not found: ${projectId}`);
        this.name = "ActivityProjectNotFoundError";
      }
    }

    export class ActivityService {

        private readonly repository: ActivityRepository;

        constructor(db: AuralithDatabase) {
            this.repository = new ActivityRepository(db);
        }

        record(input: CreateActivityInput): ActivityLog {
            const validated = createActivitySchema.parse(input);

            const projectId = validated.projectId ?? null;

            if (
            projectId !== null &&
            !this.repository.projectExists(projectId)
            ) {
            throw new ActivityProjectNotFoundError(projectId);
            }

            let metadataJson: string | null = null;

            if (validated.metadata !== undefined) {
            try {
                metadataJson = JSON.stringify(validated.metadata);

                if (metadataJson === undefined) {
                throw new Error("Metadata could not be serialized.");
                }
            } catch {
                throw new Error(
                "Activity metadata must contain JSON-serializable values."
                );
            }
            }

            return this.repository.create({
            id: randomUUID(),
            projectId,
            eventType: validated.eventType,
            message: validated.message,
            metadataJson,
            createdAt: new Date().toISOString(),
            });
        }

    list(filters: ListActivityInput = {}): ActivityLog[] {
        const validated = listActivitySchema.parse(filters);

        return this.repository.findMany(validated);
    }

    getById(id: string): ActivityLog | null { return this.repository.findById(id) }

    count( filters: Omit<ListActivityInput, "limit" | "offset"> = {} ): number {
        const validated = listActivitySchema
        .omit({ limit: true, offset: true })
        .parse(filters);

        return this.repository.count(validated);
    }
}