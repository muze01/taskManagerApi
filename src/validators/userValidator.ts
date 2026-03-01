import { z } from 'zod';
import { ROLES_LIST } from '../utils/rolesList';

// Validate MongoDB ObjectId format
const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID');

// For PATCH /:id - Update user profile
export const updateUserSchema = z.object({
    params: z.object({
        id: objectIdSchema
    }),
    body: z.object({
        username: z.string().min(3).max(30).optional(),
        email: z.email().optional(),
        password: z.string().min(6).optional()
    }).refine(
        // At least one field must be provided
        (data) => data.username || data.email || data.password,
        { message: 'At least one field must be provided for update' }
    )
    .strict()
});

// For PATCH /:id/roles - Update user roles (admin only)
export const updateUserRolesSchema = z.object({
    params: z.object({
        id: objectIdSchema
    }),
    body: z.object({
        role: z.number().int().positive()
            .refine(
                // Ensure valid role numbers (2001 = User, 5150 = Admin)
                (val) => Object.values(ROLES_LIST).includes(val),
                { message: 'Invalid role. Use 2001 for User or 5150 for Admin' }
            )
    })
    .strict()
});

export const getUsersSchema = z.object({
    query: z.object({
    roles: z.string()
        .regex(/^\d+$/)
        .transform(Number)
        .refine((val) => Object.values(ROLES_LIST).includes(val), {
        message: "Invalid role filter",
        })
        .optional(),
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    sort: z.string().optional(), // e.g., 'username', '-createdAt'
    search: z.string().optional(), // Search username or email
    }),
});

// For GET /:id or DELETE /:id - Validate ID param
export const userParamSchema = z.object({
    params: z.object({
        id: objectIdSchema
    })
});

// Export types for TypeScript
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateUserRolesInput = z.infer<typeof updateUserRolesSchema>;