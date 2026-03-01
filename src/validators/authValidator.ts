import { z } from 'zod';

export const signupSchema = z.object({
    body: z.object({
        username: z.string().min(3).max(15),
        // email: z.string().email(),
        email: z.email(),
        password: z.string().min(6).max(15)
    }).strict()
});

export const signinSchema = z.object({
    body: z.object({
        email: z.email(),
        password: z.string().min(6).max(15)
    }).strict()
});

export const verifyEmailSchema = z.object({
    body: z
    .object({
        email: z.email(),
        verificationCode: z
            .string()
            .length(6)
            .regex(/^\d+$/, "Code must be 6 digits"),
    })
    .strict(),
});

export const resendCodeSchema = z.object({
    body: z.object({
        email: z.email(),
    }),
});

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: z.email(),
    }).strict()
});

export const resetPasswordSchema = z.object({
    body: z
    .object({
        token: z
            .string()
            .length(64, "Invalid token format")
            .regex(/^[0-9a-fA-F]+$/, "Token must be a valid hex string"), // TODO: AFTER TESTS, REMOVE THESE SPECIFIC ERROR MESSAGES
        newPassword: z.string().min(6).max(15),
    })
    .strict(),
});

export type signupInput = z.infer<typeof signupSchema>;
export type signinInput = z.infer<typeof signinSchema>; // TODO: types not being used, so why?
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendCodeInput = z.infer<typeof resendCodeSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
