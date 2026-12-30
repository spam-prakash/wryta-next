
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IComment {
    note: Types.ObjectId;
    user: Types.ObjectId;
    parentComment?: Types.ObjectId | null;
    content: string;
    isEdited: boolean;
    isDeleted: boolean,
    createdAt?: Date;
    updatedAt?: Date;
}

const CommentSchema = new Schema<IComment>(
    {
        note: {
            type: Schema.Types.ObjectId,
            ref: "Note",
            required: true,
        },

        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        parentComment: {
            type: Schema.Types.ObjectId,
            ref: "Comment",
            default: null,
        },

        content: {
            type: String,
            required: true,
            trim: true,
            minlength:1,
            maxlength: 3000,
        },

        isEdited: {
            type: Boolean,
            default: false,
        },

        isDeleted: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Retrieve comments belonging to a note.
CommentSchema.index({
    note: 1,
    parentComment: 1,
    createdAt: -1,
});

// Retrieve comments written by a user.
CommentSchema.index({
    user: 1,
    createdAt: -1,
});

const Comment: Model<IComment> =
    mongoose.models.Comment ||
    mongoose.model<IComment>("Comment", CommentSchema);

export default Comment;
