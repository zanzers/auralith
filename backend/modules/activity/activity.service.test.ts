import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, it } from "node:test";
import { AuralithDatabase } from "../../types/backendTypes.js";
import { ActivityProjectNotFoundError, ActivityService } from "./activity.service.js";



describe("ActivityService", () => {
  let db: AuralithDatabase;
  let activityService: ActivityService;
  let projectId: string;

  beforeEach(() => {
    db = new Database(":memory:") as AuralithDatabase;

    db.pragma("foreign_keys = ON");

    db.exec(`
      CREATE TABLE projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        root_path TEXT NOT NULL UNIQUE,
        description TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE activity_logs (
        id TEXT PRIMARY KEY,
        project_id TEXT,
        event_type TEXT NOT NULL,
        message TEXT NOT NULL,
        metadata_json TEXT,
        created_at TEXT NOT NULL,

        FOREIGN KEY (project_id)
          REFERENCES projects(id)
          ON DELETE SET NULL
      );

      CREATE INDEX idx_activity_logs_project
        ON activity_logs(project_id);

      CREATE INDEX idx_activity_logs_created
        ON activity_logs(created_at);
    `);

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
      "/test-project",
      null,
      now,
      now
    );

    activityService = new ActivityService(db);
  });

  afterEach(() => {
    db.close();
  });

  describe("record()", () => {
    it("should record an activity successfully", () => {
      const activity = activityService.record({
        projectId,
        eventType: "project.created",
        message: "Project created successfully.",
      });

      assert.ok(activity.id);
      assert.equal(activity.project_id, projectId);
      assert.equal(activity.event_type, "project.created");
      assert.equal(
        activity.message,
        "Project created successfully."
      );
      assert.equal(activity.metadata, null);
    });

    it("should record metadata successfully", () => {
      const activity = activityService.record({
        projectId,
        eventType: "task.created",
        message: "A new task was created.",
        metadata: {
          taskId: "task-123",
          priority: "high",
          source: "task-service",
        },
      });

      assert.deepEqual(activity.metadata, {
        taskId: "task-123",
        priority: "high",
        source: "task-service",
      });
    });

    it("should record system-wide activities without a project", () => {
      const activity = activityService.record({
        eventType: "system.error",
        message: "An application error occurred.",
      });

      assert.equal(activity.project_id, null);
    });

    it("should reject an empty message", () => {
      assert.throws(() => {
        activityService.record({
          projectId,
          eventType: "project.created",
          message: "   ",
        });
      });
    });

    it("should reject an invalid event type", () => {
      assert.throws(() => {
        activityService.record({
          projectId,
          eventType: "invalid.event" as never,
          message: "Invalid event",
        });
      });
    });

    it("should reject an invalid project ID", () => {
      assert.throws(() => {
        activityService.record({
          projectId: "invalid-id",
          eventType: "project.created",
          message: "Invalid project",
        });
      });
    });

    it("should reject a nonexistent project", () => {
      assert.throws(
        () => {
          activityService.record({
            projectId: randomUUID(),
            eventType: "project.created",
            message: "Missing project",
          });
        },
        ActivityProjectNotFoundError
      );
    });

    it("should reject non-serializable metadata", () => {
      assert.throws(() => {
        activityService.record({
          projectId,
          eventType: "system.error",
          message: "Invalid metadata",
          metadata: {
            value: BigInt(123),
          },
        });
      });
    });
  });

  describe("list()", () => {
    it("should return all activities", () => {
      activityService.record({
        projectId,
        eventType: "project.created",
        message: "Project created",
      });

      activityService.record({
        projectId,
        eventType: "task.created",
        message: "Task created",
      });

      const activities = activityService.list();

      assert.equal(activities.length, 2);
    });

    it("should filter activities by project", () => {
      activityService.record({
        projectId,
        eventType: "project.created",
        message: "Project activity",
      });

      const activities = activityService.list({
        projectId,
      });

      assert.equal(activities.length, 1);
      assert.equal(activities[0].project_id, projectId);
    });

    it("should filter activities by event type", () => {
      activityService.record({
        projectId,
        eventType: "task.created",
        message: "Task created",
      });

      activityService.record({
        projectId,
        eventType: "task.completed",
        message: "Task completed",
      });

      const activities = activityService.list({
        eventType: "task.completed",
      });

      assert.equal(activities.length, 1);
      assert.equal(
        activities[0].event_type,
        "task.completed"
      );
    });

    it("should support pagination", () => {
      for (let index = 0; index < 5; index++) {
        activityService.record({
          projectId,
          eventType: "task.created",
          message: `Task ${index + 1}`,
        });
      }

      const firstPage = activityService.list({
        limit: 2,
        offset: 0,
      });

      const secondPage = activityService.list({
        limit: 2,
        offset: 2,
      });

      assert.equal(firstPage.length, 2);
      assert.equal(secondPage.length, 2);

      assert.notEqual(
        firstPage[0].id,
        secondPage[0].id
      );
    });

    it("should reject an invalid page limit", () => {
      assert.throws(() => {
        activityService.list({
          limit: 500,
        });
      });
    });
  });

  describe("getById()", () => {
    it("should retrieve an activity by ID", () => {
      const created = activityService.record({
        projectId,
        eventType: "project.created",
        message: "Project created",
      });

      const activity = activityService.getById(
        created.id
      );

      assert.ok(activity);
      assert.equal(activity.id, created.id);
    });

    it("should return null for nonexistent activities", () => {
      const activity = activityService.getById(
        randomUUID()
      );

      assert.equal(activity, null);
    });
  });

  describe("count()", () => {
    it("should count all activities", () => {
      activityService.record({
        projectId,
        eventType: "task.created",
        message: "Task one",
      });

      activityService.record({
        projectId,
        eventType: "task.created",
        message: "Task two",
      });

      assert.equal(activityService.count(), 2);
    });

    it("should count activities using filters", () => {
      activityService.record({
        projectId,
        eventType: "task.created",
        message: "Task created",
      });

      activityService.record({
        projectId,
        eventType: "task.completed",
        message: "Task completed",
      });

      assert.equal(
        activityService.count({
          eventType: "task.completed",
        }),
        1
      );
    });
  });

  describe("database behavior", () => {
    it("should preserve activity records when a project is deleted", () => {
      const created = activityService.record({
        projectId,
        eventType: "project.created",
        message: "Project created",
      });

      db.prepare("DELETE FROM projects WHERE id = ?")
        .run(projectId);

      const activity = activityService.getById(
        created.id
      );

      assert.ok(activity);
      assert.equal(activity.project_id, null);
    });
  });
});