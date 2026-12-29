import { query } from "@anthropic-ai/claude-agent-sdk";

async function main() {
    console.log("Starting Claude SDK test...");

    const response = query({
        prompt: "Reply with: Auralith Claude SDK connection successful.",
        options: {
            maxTurns: 1,
        },
    });

    for await (const message of response) {
        if (message.type === "result") {
            console.log("\nClaude response:");
            console.log(message);
        }
    }

    console.log("\nTest completed.");
}

main().catch((error) => {
    console.error("Claude SDK test failed:", error);
    process.exitCode = 1;
});