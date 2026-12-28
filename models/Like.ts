
import mongoose, { Schema, Model, Types } from "mongoose";

export interface ILike {
    user: Types.ObjectId;
    note: Types.ObjectId;
    createdAt?: Date;
}

const LikeSchema = new Schema<ILike>(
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

// A user can like a particular note only once.
LikeSchema.index(
    { user: 1, note: 1 },
    { unique: true }
);

// Retrieve all likes on a particular note.
LikeSchema.index({
    note: 1,
    createdAt: -1,
});

// Retrieve notes liked by a particular user.
LikeSchema.index({
    user: 1,
    createdAt: -1,
});

const Like: Model<ILike> =
    mongoose.models.Like ||
    mongoose.model<ILike>("Like", LikeSchema);

export default Like;
