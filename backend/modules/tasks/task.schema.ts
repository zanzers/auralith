import { z } from "zod";

export const taskStatusSchema = z.enum([ "todo", "in_progress", "blocked", "completed" ]);
export const taskPrioritySchema = z.enum(["low","normal", "high","urgent"]);


export const createTaskSchema = z.object({
  projectId: z.string().uuid(),

  title: z
    .string()
    .trim()
    .min(1, "Task title is required.")
    .max(200, "Task title cannot exceed 200 characters."),

  description: z
    .string()
    .trim()
    .max(5000, "Description cannot exceed 5000 characters.")
    .optional(),

  status: taskStatusSchema.default("todo"),

  priority: taskPrioritySchema.default("normal"),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Task title is required.")
      .max(200)
      .optional(),

    description: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .optional(),

    status: taskStatusSchema.optional(),

    priority: taskPrioritySchema.optional(),
  })
  .refine(
    (data) =>
      Object.values(data).some(
        (value) => value !== undefined
      ),
    {
      message: "At least one field must be provided.",
    }
  );

export const listTasksSchema = z.object({
  projectId: z.string().uuid().optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
});