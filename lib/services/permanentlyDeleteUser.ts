import Bookmark from "@/models/Bookmark";
import Comment from "@/models/Comment";
import Follow from "@/models/Follow";
import Like from "@/models/Like";
import Note from "@/models/Note";
import Notification from "@/models/Notification";
import NotificationPreference from "@/models/NotificationPreference";
import Otp from "@/models/Otp";
import Repost from "@/models/Repost";
import Session from "@/models/Session";
import User from "@/models/User";
import connectDB from "@/lib/db";

export async function permanentlyDeleteUser(userId: string, expiredBefore: Date) {
    await connectDB();

    const user = await User.findOne({
        _id: userId,
        deletedAt: { $ne: null },
        expiryDate: { $lte: expiredBefore },
    })
        .select("_id email")
        .lean();

    if (!user) {
        return false;
    }

    const notes = await Note.find({ user: user._id }).select("_id").lean();
    const noteIds = notes.map((note) => note._id);
    const commentsFilter = [
        { user: user._id },
        ...(noteIds.length ? [{ note: { $in: noteIds } }] : []),
    ];
    const comments = await Comment.find({ $or: commentsFilter })
        .select("_id")
        .lean();
    const commentIds = comments.map((comment) => comment._id);

    if (commentIds.length) {
        await Comment.updateMany(
            {
                parentComment: { $in: commentIds },
                _id: { $nin: commentIds },
            },
            { $set: { parentComment: null } }
        );
    }

    const noteRelatedLikeFilter = noteIds.length
        ? [{ targetId: { $in: noteIds }, targetType: "Note" }]
        : [];
    const commentRelatedLikeFilter = commentIds.length
        ? [{ targetId: { $in: commentIds }, targetType: "Comment" }]
        : [];
    const noteRelatedFilter = noteIds.length
        ? [{ note: { $in: noteIds } }]
        : [];
    const notificationFilter = [
        { recipient: user._id },
        { sender: user._id },
        ...noteRelatedFilter,
        ...(commentIds.length ? [{ comment: { $in: commentIds } }] : []),
    ];

    await Promise.all([
        Like.deleteMany({
            $or: [
                { user: user._id },
                ...noteRelatedLikeFilter,
                ...commentRelatedLikeFilter,
            ],
        }),
        Bookmark.deleteMany({ $or: [{ user: user._id }, ...noteRelatedFilter] }),
        Repost.deleteMany({ $or: [{ user: user._id }, ...noteRelatedFilter] }),
        Notification.deleteMany({ $or: notificationFilter }),
        Follow.deleteMany({
            $or: [{ follower: user._id }, { following: user._id }],
        }),
        NotificationPreference.deleteOne({ user: user._id }),
        Session.deleteMany({ userId: user._id }),
        Otp.deleteMany({ email: user.email }),
    ]);

    await Comment.deleteMany({ $or: commentsFilter });
    await Note.deleteMany({ user: user._id });

    const deletedUser = await User.findOneAndDelete({
        _id: user._id,
        deletedAt: { $ne: null },
        expiryDate: { $lte: expiredBefore },
    });

    return Boolean(deletedUser);
}
