
import mongoose, { Schema, Model, Types } from "mongoose";

export interface INotificationPreference {
    user: Types.ObjectId;

    likes: boolean;
    comments: boolean;
    replies: boolean;
    follows: boolean;
    followRequests: boolean;
    reposts: boolean;
    quoteReposts: boolean;
    mentions: boolean;
    newNotes: boolean;
    bookmarks: boolean;

    createdAt?: Date;
    updatedAt?: Date;
}

const NotificationPreferenceSchema =
    new Schema<INotificationPreference>(
        {
            user: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
                unique: true,
            },

            likes: { type: Boolean, default: true },
            comments: { type: Boolean, default: true },
            replies: { type: Boolean, default: true },
            follows: { type: Boolean, default: true },
            followRequests: { type: Boolean, default: true },
            reposts: { type: Boolean, default: true },
            quoteReposts: { type: Boolean, default: true },
            mentions: { type: Boolean, default: true },
            newNotes: { type: Boolean, default: true },
            bookmarks: { type: Boolean, default: false },
        },
        {
            timestamps: true,
        }
    );

const NotificationPreference: Model<INotificationPreference> =
    mongoose.models.NotificationPreference ||
    mongoose.model<INotificationPreference>(
        "NotificationPreference",
        NotificationPreferenceSchema
    );

export default NotificationPreference;
