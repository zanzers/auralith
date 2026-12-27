import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it,} from "node:test";
import Database from "better-sqlite3";
import { existsSync, mkdirSync, mkdtempSync, rmSync} from "node:fs";
import { ProjectService } from "../projects/project.service.js";
import { ProjectNotFoundError, TaskService } from "./task.service.js";
import { AuralithDatabase } from "../../types/backendTypes.js";









describe("TaskService", () => {
    let db: AuralithDatabase;
    let projectService: ProjectService;
    let taskService: TaskService;

    let temporaryDirectory: string;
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

        CREATE TABLE tasks (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            status TEXT NOT NULL DEFAULT 'todo'
            CHECK (
                status IN (
                'todo',
                'in_progress',
                'blocked',
                'completed'
                )
            ),
            priority TEXT NOT NULL DEFAULT 'normal'
            CHECK (
                priority IN (
                'low',
                'normal',
                'high',
                'urgent'
                )
            ),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,

            FOREIGN KEY (project_id)
            REFERENCES projects(id)
            ON DELETE CASCADE
        );
        `);

        temporaryDirectory = mkdtempSync(
        join(tmpdir(), "auralith-task-tests-")
        );

        const projectPath = join(
        temporaryDirectory,
        "test-project"
        );

        mkdirSync(projectPath);

        projectService = new ProjectService(db);

        const project = projectService.create({
        name: "Test Project",
        rootPath: projectPath,
        description: "Task service test project",
        });

        projectId = project.id;

        taskService = new TaskService(db, projectService);
    });

    afterEach(() => {
        db.close();

        rmSync(temporaryDirectory, {
        recursive: true,
        force: true,
        });
    });

    describe("create()", () => {
        it("should create a task successfully", () => {
        const task = taskService.create({
            projectId,
            title: "Implement authentication",
        });

        assert.ok(task.id);
        assert.equal(task.project_id, projectId);
        assert.equal(task.title, "Implement authentication");
        assert.equal(task.status, "todo");
        assert.equal(task.priority, "normal");
        assert.equal(task.description, null);
        });

        it("should create a task with custom status and priority", () => {
        const task = taskService.create({
            projectId,
            title: "Fix database issue",
            status: "in_progress",
            priority: "high",
        });

        assert.equal(task.status, "in_progress");
        assert.equal(task.priority, "high");
        });

        it("should reject an empty task title", () => {
        assert.throws(() => {
            taskService.create({
            projectId,
            title: "   ",
            });
        });
        });

        it("should reject an invalid project ID", () => {
        assert.throws(() => {
            taskService.create({
            projectId: "invalid-id",
            title: "Test task",
            });
        });
        });

        it("should reject a nonexistent project", () => {
        assert.throws(
            () => {
            taskService.create({
                projectId: "00000000-0000-4000-8000-000000000000",
                title: "Test task",
            });
            },
            ProjectNotFoundError
        );
        });
    });

    describe("list()", () => {
        it("should return all tasks", () => {
        taskService.create({
            projectId,
            title: "Task One",
        });

        taskService.create({
            projectId,
            title: "Task Two",
        });

        const tasks = taskService.list();

        assert.equal(tasks.length, 2);
        });

        it("should filter tasks by project", () => {
        taskService.create({
            projectId,
            title: "Project Task",
        });

        const tasks = taskService.list({
            projectId,
        });

        assert.equal(tasks.length, 1);
        assert.equal(tasks[0].project_id, projectId);
        });

        it("should filter tasks by status", () => {
        taskService.create({
            projectId,
            title: "Pending Task",
            status: "todo",
        });

        taskService.create({
            projectId,
            title: "Completed Task",
            status: "completed",
        });

        const tasks = taskService.list({
            status: "completed",
        });

        assert.equal(tasks.length, 1);
        assert.equal(tasks[0].title, "Completed Task");
        });

        it("should filter tasks by priority", () => {
        taskService.create({
            projectId,
            title: "Urgent Task",
            priority: "urgent",
        });

        taskService.create({
            projectId,
            title: "Normal Task",
            priority: "normal",
        });

        const tasks = taskService.list({
            priority: "urgent",
        });

        assert.equal(tasks.length, 1);
        assert.equal(tasks[0].priority, "urgent");
        });
    });

    describe("getById()", () => {
        it("should retrieve a task by ID", () => {
        const created = taskService.create({
            projectId,
            title: "Find this task",
        });

        const task = taskService.getById(created.id);

        assert.ok(task);
        assert.equal(task.id, created.id);
        });

        it("should return null for nonexistent tasks", () => {
        const task = taskService.getById(
            "nonexistent-task"
        );

        assert.equal(task, null);
        });
    });

    describe("update()", () => {
        it("should update task information", () => {
        const created = taskService.create({
            projectId,
            title: "Old title",
        });

        const updated = taskService.update(created.id, {
            title: "Updated title",
            status: "in_progress",
            priority: "high",
        });

        assert.ok(updated);
        assert.equal(updated.title, "Updated title");
        assert.equal(updated.status, "in_progress");
        assert.equal(updated.priority, "high");
        });

        it("should allow clearing the description", () => {
        const created = taskService.create({
            projectId,
            title: "Task with description",
            description: "Old description",
        });

        const updated = taskService.update(created.id, {
            description: null,
        });

        assert.ok(updated);
        assert.equal(updated.description, null);
        });

        it("should reject an empty update", () => {
        const created = taskService.create({
            projectId,
            title: "Test task",
        });

        assert.throws(() => {
            taskService.update(created.id, {});
        });
        });

        it("should return null when updating a nonexistent task", () => {
        const updated = taskService.update(
            "nonexistent-task",
            {
            title: "Updated title",
            }
        );

        assert.equal(updated, null);
        });
    });

    describe("delete()", () => {
        it("should delete a task successfully", () => {
        const created = taskService.create({
            projectId,
            title: "Delete this task",
        });

        const deleted = taskService.delete(created.id);

        assert.equal(deleted, true);
        assert.equal(taskService.getById(created.id), null);
        });

        it("should return false when deleting a nonexistent task", () => {
        const deleted = taskService.delete(
            "nonexistent-task"
        );

        assert.equal(deleted, false);
        });

        it("should not delete the actual project directory", () => {
        const project = projectService.getById(projectId);

        assert.ok(project);

        taskService.create({
            projectId,
            title: "Temporary task",
        });

        const tasks = taskService.list({
            projectId,
        });

        for (const task of tasks) {
            taskService.delete(task.id);
        }

        assert.equal(existsSync(project.root_path), true);
        });
    });
});