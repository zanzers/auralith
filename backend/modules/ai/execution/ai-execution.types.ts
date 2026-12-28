import type { AiSession } from "../../sessions/session.types.js";

export interface StartAiSessionInput {
    sessionId: string;
    prompt: string;
}

export interface AiExecutionResult {
    session: AiSession;
    sdkSessionId: string;
}

export interface AiExecutionOptions {
    abortController?: AbortController;
}