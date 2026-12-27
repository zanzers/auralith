import { type ProjectContext, type BuildContextOptionsType, ProjectContextNotFoundError} from "./context.types.js";
import { ProjectService } from "../projects/project.service.js";
import { TaskService } from "../tasks/task.service.js";
import { ActivityService } from "../activity/activity.service.js";
import { ContextService } from "./context.service.js";
import { buildContextSchema } from "./context.schema.js";




export class ProjectContextBuilder {
    constructor(
        private readonly projectService: ProjectService,
        private readonly taskService: TaskService,
        private readonly activityService: ActivityService,
        private readonly contextService: ContextService,
    ) {}



    build(options: BuildContextOptionsType): ProjectContext {

        const validated = buildContextSchema.parse(options);
        const project = this.projectService.getById(validated.projectId);


        if (!project) throw new ProjectContextNotFoundError(validated.projectId);

        const pagination = { projectId: validated.projectId, limit: validated.limit, offset: 0 };
        const notes = validated.includeNotes ? this.contextService.listNotes(pagination) : [];
        const decisions = validated.includeDecisions ? this.contextService.listDecisions(pagination) : [];
        const tasks = validated.includeTasks ? this.taskService.list({ projectId: validated.projectId }) : [];
        const recentActivity = validated.includeRecentActivity ? this.activityService.list(pagination) : [];
        const checkpoints = validated.includeCheckpoints ? this.contextService.listCheckpoints(pagination) : [];

        return {
            generatedAt: new Date().toISOString(),
            project,
            notes,
            decisions,
            tasks,
            recentActivity,
            checkpoints,
        };
    }
}

export { ProjectContextNotFoundError };
