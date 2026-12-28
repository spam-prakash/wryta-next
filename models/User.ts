
import mongoose, { Schema, Model } from "mongoose";

export interface IUser {
    name: string;
    username?: string;
    email: string;

    password?: string;
    googleId?: string;

    bio?: string;
    image?: string;

    accountPrivacy: "public" | "private";

    isVerified: boolean;

    createdAt?: Date;
}

const UserSchema = new Schema<IUser>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        username: {
            type: String,
            unique: true,
            sparse: true,
            lowercase: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            select: false,
        },

        googleId: {
            type: String,
            unique: true,
            sparse: true,
        },

        bio: {
            type: String,
            default: "",
            maxlength: 200,
        },

        image: {
            type: String,
            default: "",
        },

        accountPrivacy: {
            type: String,
            enum: ["public", "private"],
            default: "public",
        },

        isVerified: {
            type: Boolean,
            default: false,
        }
    },
    {
        timestamps: true,
    }
);

const User: Model<IUser> =
    mongoose.models.User ||
    mongoose.model<IUser>("User", UserSchema);

export default User;
