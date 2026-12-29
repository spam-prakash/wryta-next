
import { z } from "zod";

export const usernameSchema = z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long")
    .max(20, "Username cannot exceed 20 characters")
    .regex(
        /^[a-zA-Z0-9_.]+$/,
        "Username can only contain letters, numbers, underscores and periods"
    );

export const updateProfileSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(50, "Name cannot exceed 50 characters")
        .optional(),

    username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Username must contain at least 3 characters")
        .max(20, "Username cannot exceed 20 characters")
        .regex(
            /^[a-z0-9_.]+$/,
            "Username can only contain lowercase letters, numbers, underscores and periods"
        )
        .optional(),

    bio: z
        .string()
        .trim()
        .max(200, "Bio cannot exceed 200 characters")
        .optional(),

    image: z
        .string()
        .trim()
        .url("Invalid image URL")
        .or(z.literal(""))
        .optional(),

    accountPrivacy: z
        .enum(["public", "private"])
        .optional(),
}).strict().refine(
    (data) => Object.keys(data).length > 0,
    {
        message: "At least one field is required",
    }
);

export const followRequestSchema = z.object({
    username: usernameSchema,
}).strict();