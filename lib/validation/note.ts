
import { z } from "zod";

// Common fields
const titleSchema = z
    .string()
    .trim()
    .max(200, "Title cannot exceed 200 characters")
    .optional();

const descriptionSchema = z
    .string()
    .trim()
    .min(1, "Description is required");

const tagsSchema = z
    .array(
        z.string()
            .trim()
            .toLowerCase()
            .min(1, "Tags cannot be empty")
    )
    .max(20, "Maximum 20 tags allowed")
    .refine(
        (tags) => tags.length === new Set(tags).size,
        "Duplicate tags are not allowed"
    );

const visibilitySchema = z.enum([
    "public",
    "private",
    "unlisted",
]);

// Create note
export const createNoteSchema = z.object({
    title: titleSchema,
    description: descriptionSchema,
    tags: tagsSchema.optional().default([]),
    visibility: visibilitySchema.optional().default("private"),
});

// Update note
export const updateNoteSchema = z.object({
    title: titleSchema,
    description: descriptionSchema.optional(),
    tags: tagsSchema.optional(),
    visibility: visibilitySchema.optional(),
})
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one field is required to update"
    );

// Type inference
// export type CreateNoteInput = z.infer<typeof createNoteSchema>;
// export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
