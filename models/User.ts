
import mongoose, { Schema, Model } from "mongoose";

export interface IUser {
    name: string;
    username?: string;
    email: string;

    password?: string;
    googleId?: string;

    bio?: string;
    image?: string;

    isVerified: boolean;

    createdAt?: Date;

    deletedAt?: Date | null;
    expiryDate?: Date | null;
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

        isVerified: {
            type: Boolean,
            default: false,
        },

        deletedAt: {
            type: Date,
            default: null
        },

        expiryDate: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
    }
);

UserSchema.index({
    deletedAt: 1,
    expiryDate: 1,
});

const User: Model<IUser> =
    mongoose.models.User ||
    mongoose.model<IUser>("User", UserSchema);

export default User;
