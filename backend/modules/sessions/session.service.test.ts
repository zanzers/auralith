
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, it } from "node:test";

import { migrations } from "../../types/backendTypes.js";
import { SessionRepository } from "./session.repository.js";
import {
    InvalidSessionTransitionError,
    SessionNotFoundError,
    SessionProjectNotFoundError,
    SessionService,
} from "./session.service.js";

import type { AuralithDatabase } from "../../types/backendTypes.js";

describe("SessionService", () => {
    let db: AuralithDatabase;
    let repository: SessionRepository;
    let service: SessionService;
    let projectId: string;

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
            "Test Project",
            "/test/auralith-project",
            null,
            now,
            now,
        );

        repository = new SessionRepository(db);
        service = new SessionService(repository);
    });

    afterEach(() => {
        db.close();
    });

    describe("create", () => {
        it("should create a session", () => {
            const session = service.create({
                projectId,
                title: "Test AI Session",
                workingDirectory: "/test/auralith-project",
            });

            assert.ok(session.id);
            assert.equal(session.project_id, projectId);
            assert.equal(session.title, "Test AI Session");
            assert.equal(session.provider, "claude");
            assert.equal(session.status, "created");
        });

        it("should create a session with metadata", () => {
            const session = service.create({
                projectId,
                title: "Metadata Session",
                workingDirectory: "/test/auralith-project",
                metadata: {
                    source: "test",
                    version: 1,
                },
            });

            assert.deepEqual(session.metadata, {
                source: "test",
                version: 1,
            });
        });

        it("should reject a missing project", () => {
            assert.throws(
                () => service.create({
                    projectId: randomUUID(),
                    title: "Invalid Session",
                    workingDirectory: "/test",
                }),
                SessionProjectNotFoundError,
            );
        });

        it("should record a creation event", () => {
            const session = service.create({
                projectId,
                title: "Event Test",
                workingDirectory: "/test",
            });

            const events = service.listEvents({
                sessionId: session.id,
            });

            assert.equal(events.length, 1);
            assert.equal(events[0].event_type, "created");
        });
    });

    describe("list", () => {
        it("should list all sessions", () => {
            service.create({
                projectId,
                title: "Session One",
                workingDirectory: "/test",
            });

            service.create({
                projectId,
                title: "Session Two",
                workingDirectory: "/test",
            });

            assert.equal(service.list().length, 2);
        });

        it("should filter sessions by project", () => {
            service.create({
                projectId,
                title: "Project Session",
                workingDirectory: "/test",
            });

            assert.equal(
                service.list({ projectId }).length,
                1,
            );
        });

        it("should filter sessions by status", () => {
            const session = service.create({
                projectId,
                title: "Status Session",
                workingDirectory: "/test",
            });

            service.update(session.id, {
                status: "starting",
            });

            assert.equal(
                service.list({ status: "created" }).length,
                0,
            );

            assert.equal(
                service.list({ status: "starting" }).length,
                1,
            );
        });

        it("should support pagination", () => {
            for (let index = 0; index < 3; index++) {
                service.create({
                    projectId,
                    title: `Session ${index}`,
                    workingDirectory: "/test",
                });
            }

            assert.equal(
                service.list({ limit: 2, offset: 0 }).length,
                2,
            );

            assert.equal(
                service.list({ limit: 2, offset: 2 }).length,
                1,
            );
        });
    });

    describe("update", () => {
        it("should update session details", () => {
            const session = service.create({
                projectId,
                title: "Original Title",
                workingDirectory: "/test",
            });

            const updated = service.update(session.id, {
                title: "Updated Title",
                model: "test-model",
            });

            assert.equal(updated.title, "Updated Title");
            assert.equal(updated.model, "test-model");
        });

        it("should follow a valid lifecycle", () => {
            const session = service.create({
                projectId,
                title: "Lifecycle Test",
                workingDirectory: "/test",
            });

            service.update(session.id, { status: "starting" });
            service.update(session.id, { status: "running" });
            service.update(session.id, { status: "paused" });
            service.update(session.id, { status: "running" });

            const completed = service.update(session.id, {
                status: "completed",
            });

            assert.equal(completed.status, "completed");
            assert.ok(completed.started_at);
            assert.ok(completed.ended_at);
        });

        it("should reject invalid transitions", () => {
            const session = service.create({
                projectId,
                title: "Invalid Transition",
                workingDirectory: "/test",
            });

            assert.throws(
                () => service.update(session.id, {
                    status: "completed",
                }),
                InvalidSessionTransitionError,
            );
        });

        it("should reject updates to terminal sessions", () => {
            const session = service.create({
                projectId,
                title: "Terminal Session",
                workingDirectory: "/test",
            });

            service.update(session.id, {
                status: "cancelled",
            });

            assert.throws(
                () => service.update(session.id, {
                    status: "running",
                }),
                InvalidSessionTransitionError,
            );
        });

        it("should return an error for a missing session", () => {
            assert.throws(
                () => service.update(randomUUID(), {
                    title: "Missing Session",
                }),
                SessionNotFoundError,
            );
        });

        it("should not record an event when status does not change", () => {
            const session = service.create({
                projectId,
                title: "Same Status",
                workingDirectory: "/test",
            });

            service.update(session.id, {
                title: "Changed Title",
                status: "created",
            });

            assert.equal(
                service.countEvents({ sessionId: session.id }),
                1,
            );
        });
    });

    describe("events", () => {
        it("should record session events", () => {
            const session = service.create({
                projectId,
                title: "Event Session",
                workingDirectory: "/test",
            });

            const event = service.record({
                sessionId: session.id,
                eventType: "message",
                message: "Test message",
            });

            assert.equal(event.session_id, session.id);
            assert.equal(event.event_type, "message");
        });

        it("should preserve event metadata", () => {
            const session = service.create({
                projectId,
                title: "Metadata Event",
                workingDirectory: "/test",
            });

            const event = service.record({
                sessionId: session.id,
                eventType: "tool_use",
                message: "Tool called",
                metadata: {
                    tool: "test-tool",
                },
            });

            assert.deepEqual(event.metadata, {
                tool: "test-tool",
            });
        });

        it("should reject events for missing sessions", () => {
            assert.throws(
                () => service.record({
                    sessionId: randomUUID(),
                    eventType: "message",
                    message: "Invalid event",
                }),
                SessionNotFoundError,
            );
        });

        it("should filter and count events", () => {
            const session = service.create({
                projectId,
                title: "Event Filtering",
                workingDirectory: "/test",
            });

            service.record({
                sessionId: session.id,
                eventType: "message",
                message: "Message one",
            });

            service.record({
                sessionId: session.id,
                eventType: "error",
                message: "Error one",
            });

            assert.equal(
                service.countEvents({
                    sessionId: session.id,
                    eventType: "message",
                }),
                1,
            );

            assert.equal(
                service.countEvents({
                    sessionId: session.id,
                }),
                3,
            );
        });

        it("should support event pagination", () => {
            const session = service.create({
                projectId,
                title: "Event Pagination",
                workingDirectory: "/test",
            });

            for (let index = 0; index < 3; index++) {
                service.record({
                    sessionId: session.id,
                    eventType: "message",
                    message: `Message ${index}`,
                });
            }

            assert.equal(
                service.listEvents({
                    sessionId: session.id,
                    limit: 2,
                    offset: 0,
                }).length,
                2,
            );

            assert.equal(
                service.listEvents({
                    sessionId: session.id,
                    limit: 2,
                    offset: 2,
                }).length,
                2,
            );
        });
    });

    describe("delete", () => {
        it("should delete a session", () => {
            const session = service.create({
                projectId,
                title: "Delete Session",
                workingDirectory: "/test",
            });

            assert.equal(service.delete(session.id), true);
            assert.equal(service.getById(session.id), null);
        });

        it("should delete associated events through cascade", () => {
            const session = service.create({
                projectId,
                title: "Cascade Session",
                workingDirectory: "/test",
            });

            service.record({
                sessionId: session.id,
                eventType: "message",
                message: "Test event",
            });

            service.delete(session.id);

            const eventCount = db.prepare(`
                SELECT COUNT(*) AS total
                FROM ai_session_events
                WHERE session_id = ?
            `).get(session.id) as { total: number };

            assert.equal(eventCount.total, 0);
        });
    });

    describe("count", () => {
        it("should count sessions", () => {
            service.create({
                projectId,
                title: "Count One",
                workingDirectory: "/test",
            });

            service.create({
                projectId,
                title: "Count Two",
                workingDirectory: "/test",
            });

            assert.equal(service.count(), 2);
            assert.equal(service.count({ projectId }), 2);
        });
    });

    describe("transactions", () => {
        it("should rollback session creation when event insertion fails", () => {
            const existingSession = service.create({
                projectId,
                title: "Existing Session",
                workingDirectory: "/test",
            });

            const existingEvent = service.record({
                sessionId: existingSession.id,
                eventType: "message",
                message: "Existing event",
            });

            const newSessionId = randomUUID();
            const now = new Date().toISOString();

            assert.throws(() =>
                repository.createWithEvent(
                    {
                        id: newSessionId,
                        projectId,
                        title: "Rollback Session",
                        workingDirectory: "/test",
                        createdAt: now,
                        updatedAt: now,
                    },
                    {
                        id: existingEvent.id,
                        sessionId: existingSession.id,
                        eventType: "created",
                        message: "Duplicate event ID",
                        metadataJson: null,
                        createdAt: now,
                    },
                ),
            );

            assert.equal(repository.findById(newSessionId), null);
        });

        it("should rollback session update when event insertion fails", () => {
            const session = service.create({
                projectId,
                title: "Update Rollback Test",
                workingDirectory: "/test",
            });

            const existingEvent = service.record({
                sessionId: session.id,
                eventType: "message",
                message: "Existing event",
            });

            const now = new Date().toISOString();

            assert.throws(() =>
                repository.updateWithEvent(
                    session.id,
                    { status: "starting" },
                    now,
                    {
                        id: existingEvent.id,
                        sessionId: session.id,
                        eventType: "starting",
                        message: "Duplicate event ID",
                        metadataJson: null,
                        createdAt: now,
                    },
                ),
            );

            const unchangedSession = repository.findById(session.id);

            assert.ok(unchangedSession);
            assert.equal(unchangedSession.status, "created");
            assert.equal(
                service.countEvents({ sessionId: session.id }),
                2,
            );
        });
    });

});
