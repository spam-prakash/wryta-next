import mongoose from "mongoose";
import Note from "@/models/Note";
import Comment from "@/models/Comment";
import Like from "@/models/Like";
import Bookmark from "@/models/Bookmark";
import Repost from "@/models/Repost";
import User from "@/models/User";

const countActiveInteractions = async <T>(
    model: mongoose.Model<T>,
    match: Record<string, unknown>
) => {
    const [result] = await model.aggregate<{ count: number }>([
        {
            $match: {
                ...match,
            },
        },
        {
            $lookup: {
                from: User.collection.name,
                localField: "user",
                foreignField: "_id",
                as: "actor",
            },
        },
        { $unwind: "$actor" },
        { $match: { "actor.deletedAt": null } },
        { $count: "count" },
    ]);

    return result?.count ?? 0;
};

export async function getNoteStats(noteId: string) {
    const noteObjectId = new mongoose.Types.ObjectId(noteId);
    const [likes, comments, reposts, bookmarks, note] = await Promise.all([
        countActiveInteractions(Like, {
            targetId: noteObjectId,
            targetType: "Note",
        }),
        countActiveInteractions(Comment, {
            note: noteObjectId,
            isDeleted: false,
        }),
        countActiveInteractions(Repost, { note: noteObjectId }),
        countActiveInteractions(Bookmark, { note: noteObjectId }),
        Note.findById(noteId).select("views shares copies downloads engagementScore"),
    ]);

    if (!note) return null;

    return {
        likes,
        comments,
        reposts,
        bookmarks,
        views: note.views,
        shares: note.shares,
        copies: note.copies,
        downloads: note.downloads,
        engagementScore: note.engagementScore,
    };
}