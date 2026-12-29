import { z } from "zod";

const usernameSchema = z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long")
    .max(20, "Username cannot exceed 20 characters")
    .regex(
        /^[a-zA-Z0-9_.]+$/,
        "Username can only contain letters, numbers, underscores and periods"
    );

const emailSchema = z
    .string()
    .trim()
    .email("Please provide a valid email address");

const passwordSchema = z
    .string()
    .min(6, "Password must be at least 6 characters long");



export const signupSchema = z.object({
    email: emailSchema,

    username: usernameSchema,

    name: z
        .string()
        .trim()
        .min(2, "Name must be at least 2 characters long")
        .max(50, "Name cannot exceed 50 characters"),

    password: passwordSchema
});



export const resendOtpSchema = z.object({
    email: emailSchema,

    purpose: z.enum(["verification", "password-reset"]),
});



export const forgotPasswordSchema = z.object({
    email: emailSchema,
});



export const resetPasswordSchema = z.object({
    email: emailSchema,

    otp: z
        .string()
        .regex(/^\d{6}$/, "OTP must be exactly 6 digits"),

    newPassword: passwordSchema,
});




export const loginSchema = z.object({
    identifier: z
        .string()
        .trim()
        .min(1, "Enter your username or email")
        .refine(
            (value) =>
                emailSchema.safeParse(value).success ||
                usernameSchema.safeParse(value).success,
            "Enter a valid email address or username"
        ),

    password: passwordSchema
});

export const restoreAccountRequestSchema = z.object({
    identifier: loginSchema.shape.identifier,
});

export const restoreAccountVerifySchema = restoreAccountRequestSchema.extend({
    otp: z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
});

