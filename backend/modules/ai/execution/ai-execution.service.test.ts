import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, it } from "node:test";

import { migrations } from "../../../types/backendTypes.js";
import type { AuralithDatabase } from "../../../types/backendTypes.js";

import { SessionRepository } from "../../sessions/session.repository.js";
import { SessionService } from "../../sessions/session.service.js";

import { ClaudeClient } from "../providers/claude/claude.client.js";
import type {
    ClaudeSdkMessage,
    ClaudeSdkOptions,
    ClaudeSdkQuery,
} from "../providers/claude/claude.types.js";

import { AiExecutionService } from "./ai-execution.service.js";

describe("AiExecutionService", () => {
    let db: AuralithDatabase;
    let sessionService: SessionService;
    let executionService: AiExecutionService;
    let projectId: string;

    let createQuery: (
        prompt: string,
        options?: ClaudeSdkOptions,
    ) => ClaudeSdkQuery;

    beforeEach(() => {
        db = new Database(":memory:");
        db.pragma("foreign_keys = ON");

        for (const migration of migrations) {
            db.exec(migration.sql);
        }

        projectId = randomUUID();

        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO projects (
                id,
                name,
                root_path,
                description,
                created_at,
                updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            projectId,
            "Execution Test Project",
            "/test/auralith-project",
            null,
            now,
            now,
        );

        const repository = new SessionRepository(db);
        sessionService = new SessionService(repository);

        createQuery = () =>
            createMessages(randomUUID()) as unknown as ClaudeSdkQuery;

        const claudeClient = {
            createQuery: (
                prompt: string,
                options?: ClaudeSdkOptions,
            ) => createQuery(prompt, options),
        } as ClaudeClient;

        executionService = new AiExecutionService(
            sessionService,
            claudeClient,
        );
    });

    afterEach(() => {
        db.close();
    });

    function createSession(
        options: {
            model?: string | null;
            permissionMode?: string | null;
        } = {},
    ) {
        return sessionService.create({
            projectId,
            title: "Execution Test Session",
            workingDirectory: "/test/auralith-project",
            ...options,
        });
    }

        function createMessages(
            sdkSessionId: string,
        ): AsyncGenerator<ClaudeSdkMessage> {
            return (async function* () {
                yield {
                    type: "system",
                    subtype: "init",
                    session_id: sdkSessionId,
                } as unknown as ClaudeSdkMessage;
            })();
        }

    describe("execute", () => {
        it("should execute a Claude session successfully", async () => {
            const session = createSession();
            const sdkSessionId = randomUUID();

            createQuery = () => createMessages(sdkSessionId) as unknown as ClaudeSdkQuery;

            const result = await executionService.execute({
                sessionId: session.id,
                prompt: "Hello Claude",
            });

            assert.equal(result.session.id, session.id);
            assert.equal(result.session.status, "completed");
            assert.equal(result.sdkSessionId, sdkSessionId);
            assert.equal(result.session.sdk_session_id, sdkSessionId);
            assert.ok(result.session.started_at);
            assert.ok(result.session.ended_at);
        });

        it("should record lifecycle events during execution", async () => {
            const session = createSession();

            createQuery = () =>
                createMessages(randomUUID()) as unknown as ClaudeSdkQuery;

            await executionService.execute({
                sessionId: session.id,
                prompt: "Test lifecycle",
            });

            const events = sessionService.listEvents({
                sessionId: session.id,
            });

            assert.deepEqual(
                events.map((event) => event.event_type).sort(),
                ["completed", "created", "started", "starting"].sort(),
            );
        });

        it("should reject a missing session", async () => {
            await assert.rejects(
                executionService.execute({
                    sessionId: randomUUID(),
                    prompt: "Hello",
                }),
                /Session not found/,
            );
        });

        it("should reject a session that is not in created status", async () => {
            const session = createSession();

            sessionService.update(session.id, {
                status: "cancelled",
            });

            await assert.rejects(
                executionService.execute({
                    sessionId: session.id,
                    prompt: "Hello",
                }),
                /Cannot execute session/,
            );
        });

        it("should mark the session as failed when Claude throws", async () => {
            const session = createSession();

            createQuery = () => {
                throw new Error("Claude SDK connection failed");
            };

            await assert.rejects(
                executionService.execute({
                    sessionId: session.id,
                    prompt: "Hello",
                }),
                /Claude SDK connection failed/,
            );

            const failedSession = sessionService.getById(session.id);

            assert.ok(failedSession);
            assert.equal(failedSession.status, "failed");
            assert.equal(
                failedSession.error_message,
                "Claude SDK connection failed",
            );

            const events = sessionService.listEvents({
                sessionId: session.id,
            });

            assert.ok(
                events.some((event) => event.event_type === "error"),
            );
        });

        it("should fail when Claude does not return a session ID", async () => {
            const session = createSession();

            createQuery = async function* () {
                yield {
                    type: "system",
                    subtype: "init",
                } as ClaudeSdkMessage;
            } as unknown as typeof createQuery;

            await assert.rejects(
                executionService.execute({
                    sessionId: session.id,
                    prompt: "Hello",
                }),
                /without returning a session ID/,
            );

            const failedSession = sessionService.getById(session.id);

            assert.equal(failedSession?.status, "failed");
        });

        it("should reject unsupported permission modes", async () => {
            const session = createSession({
                permissionMode: "invalid-mode",
            });

            await assert.rejects(
                executionService.execute({
                    sessionId: session.id,
                    prompt: "Hello",
                }),
                /Unsupported Claude permission mode/,
            );

            assert.equal(
                sessionService.getById(session.id)?.status,
                "created",
            );
        });
    });
});