
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IRepost {
    user: Types.ObjectId;
    note: Types.ObjectId;
    type: "simple" | "quote";
    commentary?: string;
    createdAt?: Date;
    updatedAt?: Date;
}

const RepostSchema = new Schema<IRepost>(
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

        type: {
            type: String,
            enum: ["simple", "quote"],
            required: true,
        },

        commentary: {
            type: String,
            trim: true,
            maxlength: 3000,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

// A user can repost the same note only once.
RepostSchema.index(
    { user: 1, note: 1 },
    { unique: true }
);

RepostSchema.index({
    note: 1,
    createdAt: -1,
});

RepostSchema.index({
    user: 1,
    createdAt: -1,
});

const Repost: Model<IRepost> =
    mongoose.models.Repost ||
    mongoose.model<IRepost>("Repost", RepostSchema);

export default Repost;
