import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, it } from "node:test";

import Database from "better-sqlite3";

import type { AuralithDatabase } from "../../types/backendTypes.js";

import { initialSchema } from "../../db/schema/initials.js";
import { contextSchema } from "../../db/schema/context.js";

import { ProjectService } from "../projects/project.service.js";
import { TaskService } from "../tasks/task.service.js";
import { ActivityService } from "../activity/activity.service.js";

import { ContextRepository } from "./context.repository.js";
import { ContextService } from "./context.service.js";
import {
  ProjectContextBuilder,
  ProjectContextNotFoundError,
} from "./context.builder.js";

describe("ProjectContextBuilder", () => {
  let db: AuralithDatabase;

  let projectService: ProjectService;
  let taskService: TaskService;
  let activityService: ActivityService;
  let contextService: ContextService;
  let contextBuilder: ProjectContextBuilder;

  let projectId: string;

  beforeEach(() => {
    db = new Database(":memory:") as AuralithDatabase;

    db.pragma("foreign_keys = ON");

    db.exec(initialSchema);
    db.exec(contextSchema);

    projectId = randomUUID();

    db.prepare(`
      INSERT INTO projects (
        id,
        name,
        root_path,
        description
      )
      VALUES (?, ?, ?, ?)
    `).run(
      projectId,
      "Auralith Test Project",
      `/test/${projectId}`,
      "Project context builder test",
    );

    projectService = new ProjectService(db);
    taskService = new TaskService(db, projectService);
    activityService = new ActivityService(db);

    const contextRepository = new ContextRepository(db);
    contextService = new ContextService(contextRepository);

    contextBuilder = new ProjectContextBuilder(
      projectService,
      taskService,
      activityService,
      contextService,
    );
  });

  afterEach(() => {
    db.close();
  });

  describe("build()", () => {
    it("should build complete project context", () => {
      contextService.createNote({
        projectId,
        title: "Database Architecture",
        content: "Auralith uses SQLite.",
        category: "technical",
      });

      contextService.createDecision({
        projectId,
        title: "Database Decision",
        context: "The application needs local storage.",
        decision: "Use better-sqlite3.",
      });

      taskService.create({
        projectId,
        title: "Implement context builder",
      });

      activityService.record({
        projectId,
        eventType: "task.created",
        message: "Context builder task created.",
      });

      contextService.createCheckpoint({
        projectId,
        title: "Backend Milestone",
        commitHash: "abc123",
      });

      const context = contextBuilder.build({ projectId });

      assert.equal(context.project.id, projectId);
      assert.equal(context.project.name, "Auralith Test Project");

      assert.equal(context.notes.length, 1);
      assert.equal(context.decisions.length, 1);
      assert.equal(context.tasks.length, 1);
      assert.equal(context.recentActivity.length, 1);
      assert.equal(context.checkpoints.length, 1);

      assert.ok(
        !Number.isNaN(Date.parse(context.generatedAt)),
      );
    });

    it("should return empty arrays when context sections are disabled", () => {
      contextService.createNote({
        projectId,
        title: "Test Note",
        content: "Test content.",
      });

      taskService.create({
        projectId,
        title: "Test Task",
      });

      const context = contextBuilder.build({
        projectId,
        includeNotes: false,
        includeDecisions: false,
        includeTasks: false,
        includeRecentActivity: false,
        includeCheckpoints: false,
      });

      assert.equal(context.notes.length, 0);
      assert.equal(context.decisions.length, 0);
      assert.equal(context.tasks.length, 0);
      assert.equal(context.recentActivity.length, 0);
      assert.equal(context.checkpoints.length, 0);

      assert.equal(context.project.id, projectId);
    });

    it("should include only the requested sections", () => {
      contextService.createNote({
        projectId,
        title: "Included Note",
        content: "This should appear.",
      });

      contextService.createDecision({
        projectId,
        title: "Excluded Decision",
        context: "Test context.",
        decision: "Test decision.",
      });

      const context = contextBuilder.build({
        projectId,
        includeNotes: true,
        includeDecisions: false,
        includeTasks: false,
        includeRecentActivity: false,
        includeCheckpoints: false,
      });

      assert.equal(context.notes.length, 1);
      assert.equal(context.decisions.length, 0);
      assert.equal(context.tasks.length, 0);
      assert.equal(context.recentActivity.length, 0);
      assert.equal(context.checkpoints.length, 0);
    });

    it("should reject a nonexistent project", () => {
      assert.throws(
        () => contextBuilder.build({
          projectId: randomUUID(),
        }),
        ProjectContextNotFoundError,
      );
    });

    it("should reject an invalid project ID", () => {
      assert.throws(
        () => contextBuilder.build({
          projectId: "invalid-id",
        }),
      );
    });

    it("should reject a limit greater than 100", () => {
      assert.throws(
        () => contextBuilder.build({
          projectId,
          limit: 150,
        }),
      );
    });

    it("should reject a limit below 1", () => {
      assert.throws(
        () => contextBuilder.build({
          projectId,
          limit: 0,
        }),
      );
    });

    it("should respect the context collection limit", () => {
      for (let index = 0; index < 5; index++) {
        contextService.createNote({
          projectId,
          title: `Note ${index + 1}`,
          content: `Content ${index + 1}`,
        });

        contextService.createCheckpoint({
          projectId,
          title: `Checkpoint ${index + 1}`,
        });
      }

      const context = contextBuilder.build({
        projectId,
        limit: 2,
      });

      assert.equal(context.notes.length, 2);
      assert.equal(context.checkpoints.length, 2);
    });

    it("should return empty collections for a project without context", () => {
      const context = contextBuilder.build({ projectId });

      assert.equal(context.notes.length, 0);
      assert.equal(context.decisions.length, 0);
      assert.equal(context.tasks.length, 0);
      assert.equal(context.recentActivity.length, 0);
      assert.equal(context.checkpoints.length, 0);
    });
  });
});