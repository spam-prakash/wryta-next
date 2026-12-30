
import mongoose, { Schema, Model, Types } from "mongoose";

export interface ILike {
    user: Types.ObjectId;
    targetId: Types.ObjectId;
    targetType: "Note" | "Comment";
    createdAt?: Date;
}

const LikeSchema = new Schema<ILike>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        targetId: {
            type: Schema.Types.ObjectId,
            required: true,
            refPath: "targetType",
        },

        targetType: {
            type: String,
            enum: ["Note", "Comment"],
            required: true,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

// A user can like a particular target only once.
LikeSchema.index(
    { user: 1, targetId: 1, targetType: 1 },
    { unique: true }
);

// Retrieve all likes on a particular target.
LikeSchema.index({
    targetId: 1,
    targetType: 1,
    createdAt: -1,
});

// Retrieve targets liked by a particular user.
LikeSchema.index({
    user: 1,
    createdAt: -1,
});

const Like: Model<ILike> =
    mongoose.models.Like ||
    mongoose.model<ILike>("Like", LikeSchema);

export default Like;
