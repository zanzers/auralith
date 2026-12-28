export type ClaudeErrorCode =
    | "CLAUDE_SDK_ERROR"
    | "CLAUDE_AUTH_ERROR"
    | "CLAUDE_PERMISSION_ERROR"
    | "CLAUDE_CONNECTION_ERROR"
    | "CLAUDE_UNKNOWN_ERROR";

    
export class ClaudeProviderError extends Error {
    constructor(
        message: string,
        public readonly code: ClaudeErrorCode = "CLAUDE_UNKNOWN_ERROR",
        options?: ErrorOptions,
    ) {
        super(message, options);

        this.name = "ClaudeProviderError";
    }
}