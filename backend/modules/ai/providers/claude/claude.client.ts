import { query } from "@anthropic-ai/claude-agent-sdk";
import type { ClaudeSdkOptions, ClaudeSdkQuery,} from "./claude.types.js";

export class ClaudeClient { createQuery(prompt: string,options?: ClaudeSdkOptions): ClaudeSdkQuery {
        return query({ prompt, options });
    }
}