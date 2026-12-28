import { SessionService } from "../../sessions/session.service.js";
import { ClaudeClient } from "../providers/claude/claude.client.js";
import { ClaudeProviderError } from "../providers/claude/claude.errors.js";
import { PERMISSION_MODES, type ClaudeSdkOptions } from "../providers/claude/claude.types.js";
import type { AiExecutionOptions, AiExecutionResult, StartAiSessionInput } from "./ai-execution.types.js";




export class AiExecutionService {
    constructor(
        private readonly sessionService: SessionService,
        private readonly claudeClient: ClaudeClient,
    ) {}

    async execute(
        input: StartAiSessionInput,
        executionOptions: AiExecutionOptions = {},
    ): Promise<AiExecutionResult> {
        const session = this.sessionService.getById(input.sessionId);

        if (!session) {
            throw new Error(`Session not found: ${input.sessionId}`);
        }

        if (session.status !== "created") {
            throw new Error(
                `Cannot execute session with status: ${session.status}`,
            );
        }

        const permissionMode = PERMISSION_MODES.find(
            (mode) => mode === session.permission_mode,
        );

        if (session.permission_mode && !permissionMode) {
            throw new ClaudeProviderError(
                `Unsupported Claude permission mode: ${session.permission_mode}`,
                "CLAUDE_PERMISSION_ERROR",
            );
        }

        const sdkOptions: ClaudeSdkOptions = {
            cwd: session.working_directory,
            ...(session.model ? { model: session.model } : {}),
            ...(permissionMode ? { permissionMode } : {}),
            ...(executionOptions.abortController
                ? { abortController: executionOptions.abortController }
                : {}),
        };

        let sdkSessionId: string | null = null;

        try {
            this.sessionService.update(session.id, {
                status: "starting",
            });

            const query = this.claudeClient.createQuery(
                input.prompt,
                sdkOptions,
            );

            for await (const message of query) {
                if (
                    "session_id" in message &&
                    typeof message.session_id === "string"
                ) {
                    sdkSessionId = message.session_id;
                }

                if (sdkSessionId) {
                    const currentSession =
                        this.sessionService.getById(session.id);

                    if (currentSession?.status === "starting") {
                        this.sessionService.update(session.id, {
                            status: "running",
                            sdkSessionId,
                        });
                    }
                }
            }

            if (!sdkSessionId) {
                throw new ClaudeProviderError(
                    "Claude execution finished without returning a session ID.",
                    "CLAUDE_SDK_ERROR",
                );
            }

            const completedSession = this.sessionService.update(
                session.id,
                {
                    status: "completed",
                    sdkSessionId,
                },
            );

            return {
                session: completedSession,
                sdkSessionId,
            };
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Unknown Claude execution error.";

            const currentSession =
                this.sessionService.getById(session.id);

            if (
                currentSession &&
                ["starting", "running"].includes(currentSession.status)
            ) {
                this.sessionService.update(session.id, {
                    status: "failed",
                    errorMessage: errorMessage.slice(0, 5000),
                });
            }

            try {
                this.sessionService.record({
                    sessionId: session.id,
                    eventType: "error",
                    message: errorMessage.slice(0, 5000),
                });
            } catch {
                
            }

            throw error;
        }
    }
}