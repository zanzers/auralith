import { Options, PermissionMode, Query, SDKMessage } from "@anthropic-ai/claude-agent-sdk";



export type ClaudePermissionMode = PermissionMode;
export type ClaudeSdkOptions = Options;
export type ClaudeSdkQuery =  Query;
export type ClaudeSdkMessage = SDKMessage;



export const PERMISSION_MODES = [
    "default",
    "acceptEdits",
    "bypassPermissions",
    "plan",
    "dontAsk",
    "auto",
] as const;
