import mongoose from "mongoose";
import { z } from "zod";

const commentContentMessage =
    "Comment must contain between 1 and 3000 characters";

export const createCommentSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, commentContentMessage)
        .max(3000, commentContentMessage),
    parentComment: z.union([
        z.string().refine(
            (value) => mongoose.isValidObjectId(value),
            "Invalid parent comment ID"
        ),
        z.null(),
    ]).optional(),
}).strict();

export const updateCommentSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, commentContentMessage)
        .max(3000, commentContentMessage),
}).strict();
