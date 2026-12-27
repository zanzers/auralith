import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import type { AuralithDatabase } from "../../types/backendTypes.js";
import { initialSchema } from "../../db/schema/initials.js";
import { contextSchema } from "../../db/schema/context.js";
import { ContextProjectNotFoundError, ContextSerializationError, ContextService } from "./context.service.js";
import { ContextRepository } from "./context.repository.js";




describe("ContextService", () => {

    let db: AuralithDatabase;
    let repository: ContextRepository;
    let service: ContextService;
    let projectId: string;

    beforeEach(() => {
        db = new Database(":memory:");
        db.pragma("foreign_keys = ON");

        db.exec(initialSchema);
        db.exec(contextSchema);

        repository = new ContextRepository(db);
        service = new ContextService(repository);

        projectId = randomUUID();

        db.prepare(`
        INSERT INTO projects (id, name, root_path, description)
        VALUES (?, ?, ?, ?)
        `).run(
        projectId,
        "Auralith Test Project",
        `C:/test/${projectId}`,
        "Context service test project",
        );
    });

    afterEach(() => {  db.close();
    });

    describe("Notes", () => {
        it("creates a project note", () => {
        const note = service.createNote({
            projectId,
            title: "Database Architecture",
            content: "Auralith uses SQLite for persistent storage.",
            category: "technical",
        });

        assert.equal(note.project_id, projectId);
        assert.equal(note.title, "Database Architecture");
        assert.equal(note.category, "technical");
        });

        it("uses the default category when omitted", () => {
        const note = service.createNote({
            projectId,
            title: "General Note",
            content: "A general project note.",
        });

        assert.equal(note.category, "general");
        });

        it("rejects a note with an invalid title", () => {
        assert.throws(
            () => service.createNote({
            projectId,
            title: " ",
            content: "Valid content",
            }),
        );
        });

        it("rejects a note for a nonexistent project", () => {
        assert.throws(
            () => service.createNote({
            projectId: randomUUID(),
            title: "Invalid Project",
            content: "This project does not exist.",
            }),
            ContextProjectNotFoundError,
        );
        });

        it("retrieves a note by ID", () => {
        const created = service.createNote({
            projectId,
            title: "Retrieve Note",
            content: "Testing retrieval.",
        });

        const retrieved = service.getNoteById(created.id);

        assert.equal(retrieved?.id, created.id);
        assert.equal(retrieved?.title, "Retrieve Note");
        });

        it("returns null for a nonexistent note", () => {
        assert.equal(service.getNoteById(randomUUID()), null);
        });

        it("lists notes belonging to a project", () => {
        service.createNote({
            projectId,
            title: "Note One",
            content: "First note.",
        });

        service.createNote({
            projectId,
            title: "Note Two",
            content: "Second note.",
        });

        const notes = service.listNotes({ projectId });

        assert.equal(notes.length, 2);
        });

        it("updates a note", () => {
        const created = service.createNote({
            projectId,
            title: "Old Title",
            content: "Old content.",
        });

        const updated = service.updateNote(created.id, {
            title: "New Title",
            content: "Updated content.",
        });

        assert.equal(updated?.title, "New Title");
        assert.equal(updated?.content, "Updated content.");
        });

        it("rejects an empty note update", () => {
        const created = service.createNote({
            projectId,
            title: "Existing Note",
            content: "Existing content.",
        });

        assert.throws(() => service.updateNote(created.id, {}));
        });

        it("deletes a note", () => {
        const created = service.createNote({
            projectId,
            title: "Delete Me",
            content: "Temporary note.",
        });

        assert.equal(service.deleteNote(created.id), true);
        assert.equal(service.getNoteById(created.id), null);
        });
    });

    describe("Decisions", () => {
        it("creates a project decision", () => {
        const decision = service.createDecision({
            projectId,
            title: "Use SQLite",
            context: "Auralith needs local persistent storage.",
            decision: "Use better-sqlite3.",
            rationale: "Simple and reliable local database.",
            alternatives: "JSON files",
        });

        assert.equal(decision.project_id, projectId);
        assert.equal(decision.title, "Use SQLite");
        assert.equal(decision.status, "accepted");
        });

        it("creates a decision with a proposed status", () => {
        const decision = service.createDecision({
            projectId,
            title: "Future Architecture",
            context: "Considering an architectural change.",
            decision: "Evaluate the proposal.",
            status: "proposed",
        });

        assert.equal(decision.status, "proposed");
        });

        it("rejects an invalid decision status", () => {
        assert.throws(
            () => service.createDecision({
            projectId,
            title: "Invalid Status",
            context: "Test context.",
            decision: "Test decision.",
            status: "invalid" as "accepted",
            }),
        );
        });

        it("retrieves a decision by ID", () => {
        const created = service.createDecision({
            projectId,
            title: "Retrieve Decision",
            context: "Testing.",
            decision: "Keep the current architecture.",
        });

        const retrieved = service.getDecisionById(created.id);

        assert.equal(retrieved?.id, created.id);
        });

        it("lists project decisions", () => {
        service.createDecision({
            projectId,
            title: "Decision One",
            context: "Context one.",
            decision: "Decision one.",
        });

        service.createDecision({
            projectId,
            title: "Decision Two",
            context: "Context two.",
            decision: "Decision two.",
        });

        const decisions = service.listDecisions({ projectId });

        assert.equal(decisions.length, 2);
        });

        it("updates a decision", () => {
        const created = service.createDecision({
            projectId,
            title: "Old Decision",
            context: "Original context.",
            decision: "Original decision.",
        });

        const updated = service.updateDecision(created.id, {
            title: "Updated Decision",
            status: "superseded",
        });

        assert.equal(updated?.title, "Updated Decision");
        assert.equal(updated?.status, "superseded");
        });

        it("rejects an empty decision update", () => {
        const created = service.createDecision({
            projectId,
            title: "Existing Decision",
            context: "Context.",
            decision: "Decision.",
        });

        assert.throws(() => service.updateDecision(created.id, {}));
        });

        it("deletes a decision", () => {
        const created = service.createDecision({
            projectId,
            title: "Delete Decision",
            context: "Context.",
            decision: "Decision.",
        });

        assert.equal(service.deleteDecision(created.id), true);
        assert.equal(service.getDecisionById(created.id), null);
        });
    });

    describe("Checkpoints", () => {
        it("creates a checkpoint", () => {
        const checkpoint = service.createCheckpoint({
            projectId,
            title: "Initial Backend",
            description: "Backend foundation completed.",
            commitHash: "abc123def456",
        });

        assert.equal(checkpoint.project_id, projectId);
        assert.equal(checkpoint.title, "Initial Backend");
        assert.equal(checkpoint.commit_hash, "abc123def456");
        });

        it("stores and retrieves checkpoint metadata", () => {
        const metadata = {
            branch: "master",
            version: "0.1.0",
            completed: true,
        };

        const checkpoint = service.createCheckpoint({
            projectId,
            title: "Metadata Test",
            metadata,
        });

        const retrieved = service.getCheckpointById(checkpoint.id);

        assert.deepEqual(retrieved?.metadata, metadata);
        });

        it("rejects metadata that cannot be serialized", () => {
        const metadata = {
            invalidValue: BigInt(123),
        };

        assert.throws(
            () => service.createCheckpoint({
            projectId,
            title: "Invalid Metadata",
            metadata,
            }),
            ContextSerializationError,
        );
        });

        it("rejects checkpoints for nonexistent projects", () => {
        assert.throws(
            () => service.createCheckpoint({
            projectId: randomUUID(),
            title: "Invalid Checkpoint",
            }),
            ContextProjectNotFoundError,
        );
        });

        it("lists project checkpoints", () => {
        service.createCheckpoint({
            projectId,
            title: "Checkpoint One",
        });

        service.createCheckpoint({
            projectId,
            title: "Checkpoint Two",
        });

        const checkpoints = service.listCheckpoints({ projectId });

        assert.equal(checkpoints.length, 2);
        });

        it("deletes a checkpoint", () => {
        const created = service.createCheckpoint({
            projectId,
            title: "Delete Checkpoint",
        });

        assert.equal(service.deleteCheckpoint(created.id), true);
        assert.equal(service.getCheckpointById(created.id), null);
        });
    });

    describe("Project deletion", () => {
        it("cascades project deletion to all context records", () => {
        service.createNote({
            projectId,
            title: "Project Note",
            content: "This should be deleted.",
        });

        service.createDecision({
            projectId,
            title: "Project Decision",
            context: "Context.",
            decision: "Decision.",
        });

        service.createCheckpoint({
            projectId,
            title: "Project Checkpoint",
        });

        db.prepare("DELETE FROM projects WHERE id = ?").run(projectId);

        const noteCount = db.prepare(
            "SELECT COUNT(*) AS count FROM project_notes WHERE project_id = ?",
        ).get(projectId) as { count: number };

        const decisionCount = db.prepare(
            "SELECT COUNT(*) AS count FROM project_decisions WHERE project_id = ?",
        ).get(projectId) as { count: number };

        const checkpointCount = db.prepare(
            "SELECT COUNT(*) AS count FROM project_checkpoints WHERE project_id = ?",
        ).get(projectId) as { count: number };

        assert.equal(noteCount.count, 0);
        assert.equal(decisionCount.count, 0);
        assert.equal(checkpointCount.count, 0);
        });
    });
});