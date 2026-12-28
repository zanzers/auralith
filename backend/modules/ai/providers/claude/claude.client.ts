import { query } from "@anthropic-ai/claude-agent-sdk";
import { ClaudeSdkOptions } from "./claude.types";




export class ClaudeClient { createQuery(prompt: string, options?: ClaudeSdkOptions) {
    return query({ prompt, options });
    }
}
