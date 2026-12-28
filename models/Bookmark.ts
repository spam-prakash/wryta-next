
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IBookmark {
    user: Types.ObjectId;
    note: Types.ObjectId;
    createdAt?: Date;
}

const BookmarkSchema = new Schema<IBookmark>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        note: {
            type: Schema.Types.ObjectId,
            ref: "Note",
            required: true,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

BookmarkSchema.index(
    { user: 1, note: 1 },
    { unique: true }
);


const Bookmark: Model<IBookmark> =
    mongoose.models.Bookmark ||
    mongoose.model<IBookmark>("Bookmark", BookmarkSchema);

export default Bookmark;
