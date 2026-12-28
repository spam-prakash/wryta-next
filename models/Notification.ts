
import mongoose, { Schema, Model, Types } from "mongoose";

export type NotificationType =
    | "like"
    | "comment"
    | "reply"
    | "follow"
    | "follow_request"
    | "follow_accepted"
    | "repost"
    | "quote_repost"
    | "mention"
    | "new_note";

export interface INotification {
    recipient: Types.ObjectId;
    sender?: Types.ObjectId;
    type: NotificationType;
    note?: Types.ObjectId;
    comment?: Types.ObjectId;
    follow?: Types.ObjectId;
    message?: string;
    isRead: boolean;
    createdAt?: Date;
}

const NotificationSchema = new Schema<INotification>(
    {
        recipient: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        sender: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        type: {
            type: String,
            enum: [
                "like",
                "comment",
                "reply",
                "follow",
                "follow_request",
                "follow_accepted",
                "repost",
                "quote_repost",
                "mention",
                "new_note",
            ],
            required: true,
        },

        note: {
            type: Schema.Types.ObjectId,
            ref: "Note",
            default: null,
        },

        comment: {
            type: Schema.Types.ObjectId,
            ref: "Comment",
            default: null,
        },

        follow: {
            type: Schema.Types.ObjectId,
            ref: "Follow",
            default: null,
        },

        message: {
            type: String,
            default: "",
            maxlength: 500,
        },

        isRead: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

NotificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1,
});

const Notification: Model<INotification> =
    mongoose.models.Notification ||
    mongoose.model<INotification>("Notification", NotificationSchema);

export default Notification;
