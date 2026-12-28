import { z } from "zod";

export const signupSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please provide a valid email address"),

    username: z
        .string()
        .trim()
        .min(3, "Username must be at least 3 characters long")
        .max(20, "Username cannot exceed 20 characters")
        .regex(
            /^[a-zA-Z0-9_]+$/,
            "Username can only contain letters, numbers and underscores"
        ),

    name: z
        .string()
        .trim()
        .min(2, "Name must be at least 2 characters long")
        .max(50, "Name cannot exceed 50 characters"),

    password: z
        .string()
        .min(6, "Password must be at least 6 characters long"),
});

export const resendOtpSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please provide a valid email address"),

    purpose: z.enum(["verification", "password-reset"]),
});

export const forgotPasswordSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please provide a valid email address"),
});

export const resetPasswordSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please provide a valid email address"),

    otp: z
        .string()
        .regex(/^\d{6}$/, "OTP must be exactly 6 digits"),

    newPassword: z
        .string()
        .min(6, "Password must be at least 6 characters long"),
});

export const loginSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, "Username must be at least 3 characters long")
        .max(20, "Username cannot exceed 20 characters")
        .regex(
            /^[a-zA-Z0-9_]+$/,
            "Username can only contain letters, numbers and underscores"
        ),
        
    email: z
        .string()
        .trim()
        .email("Please provide a valid email address"),

    password: z
        .string()
        .min(1, "Password is required"),
});

