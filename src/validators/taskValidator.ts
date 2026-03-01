import { z } from "zod";

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID');

export const createTaskSchema = z.object({
    body: z.object({
        title: z.string().min(1).max(50),
        description: z.string().min(1).max(100).optional(),
        priority: z.enum(["low", "medium", "high"]).default("medium"),
        dueDate: z.iso
                .datetime()
                .refine((date) => new Date(date) > new Date(), {
                    message: "Due date must be in the future",
                })
                .optional(),
        assignedTo: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
    })
    .strict(),
});

export const updateTaskSchema = z.object({
    params: z.object({
        id: objectIdSchema
    }),
    body: z.object({
        title: z.string().min(1).max(50).optional(),
        description: z.string().min(1).max(100).optional(),
        status: z.enum(["todo", "in-progress", "completed"]).optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
        dueDate: z.iso
            .datetime()
            .refine((date) => new Date(date) > new Date(), {
                message: "Due date must be in the future",
            })
            .optional(),
        assignedTo: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/)
        .optional(),
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        { message: "At least one field must be provided for update" },
    )
    .strict(),
});

export const getTasksSchema = z.object({
    query: z.object({
        status: z.enum(["todo", "in-progress", "completed"]).optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
        page: z.string().regex(/^\d+$/).transform(Number).optional(),
        limit: z.string().regex(/^\d+$/).transform(Number).optional(),
        sort: z.string().optional(),
    }),
});

export const userParamSchema = z.object({
    params: z.object({
        id: objectIdSchema
    })
});

