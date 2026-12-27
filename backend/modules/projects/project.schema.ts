import z from "zod";


export const createProjectSchema = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    rootPath: z.string().trim().min(1),
    description: z.string().trim().max(1000).optional(),
});

export const updateProjectSchema = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
}).refine(
    (data) => data.name !== undefined || data.description !== undefined,
    { message: "At least one field must be provided."}
);