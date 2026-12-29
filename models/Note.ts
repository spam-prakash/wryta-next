
import mongoose, { Schema, Model, Types } from "mongoose";

export interface INote {
    title?: string;
    description: string;
    tags: string[];

    user: Types.ObjectId;

    visibility: "public" | "private" | "unlisted";

    shares: number;
    copies: number;
    downloads: number;
    views: number;
    engagementScore: number;

    publishedAt?: Date | null;
    modifiedAt?: Date;

    deletedAt?: Date | null;
    expiryDate?:Date |null;

    createdAt?: Date;
    updatedAt?: Date;
}

const NoteSchema = new Schema<INote>(
    {
        title: {
            type: String,
            trim: true,
            maxlength: 200,
            default: "",
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        tags: {
            type: [{
                type: String,
                lowercase: true,
                trim: true,
            }],
            default: [],
            validate: {
                validator: (tags: string[]) =>
                    tags.length === new Set(tags).size,
                message: "Duplicate tags are not allowed.",
            },
        },

        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        visibility: {
            type: String,
            enum: ["public", "private", "unlisted"],
            default: "private",
            required: true,
        },

        shares: {
            type: Number,
            default: 0,
            min: 0,
        },

        copies: {
            type: Number,
            default: 0,
            min: 0,
        },

        downloads: {
            type: Number,
            default: 0,
            min: 0,
        },

        views: {
            type: Number,
            default: 0,
            min: 0,
        },

        engagementScore: {
            type: Number,
            default: 0,
            min: 0,
        },

        publishedAt: {
            type: Date,
            default: null,
        },

        modifiedAt: {
            type: Date,
            default: null,
        },

        deletedAt: {
            type: Date,
            default: null,
        },
        expiryDate: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// User's notes
NoteSchema.index({
    user: 1,
    createdAt: -1,
});

// Public discovery
NoteSchema.index({
    visibility: 1,
    publishedAt: -1,
});

// Tag discovery
NoteSchema.index({
    tags: 1,
    visibility: 1,
});

// Trash cleanup
NoteSchema.index({
    deletedAt: 1,
    expiryDate: 1,
});

const Note: Model<INote> =
    mongoose.models.Note ||
    mongoose.model<INote>("Note", NoteSchema);

export default Note;
