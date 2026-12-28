
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IFollow {
    follower: Types.ObjectId;
    following: Types.ObjectId;
    status: "pending" | "accepted";
    createdAt?: Date;
    updatedAt?: Date;
}

const FollowSchema = new Schema<IFollow>(
    {
        follower: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        following: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        status: {
            type: String,
            enum: ["pending", "accepted"],
            default: "pending",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// A user can follow another user only once.
FollowSchema.index(
    { follower: 1, following: 1 },
    { unique: true }
);

// Helps retrieve followers and pending requests.
FollowSchema.index({
    following: 1,
    status: 1,
    createdAt: -1,
});

// Helps retrieve the accounts a user follows.
FollowSchema.index({
    follower: 1,
    status: 1,
    createdAt: -1,
});

const Follow: Model<IFollow> =
    mongoose.models.Follow ||
    mongoose.model<IFollow>("Follow", FollowSchema);

export default Follow;
