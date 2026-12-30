import Bookmark from "@/models/Bookmark";
import Comment from "@/models/Comment";
import Like from "@/models/Like";
import Note from "@/models/Note";
import Notification from "@/models/Notification";
import Repost from "@/models/Repost";
import connectDB from "@/lib/db";

interface PermanentDeleteOptions {
    ownerId?: string;
    expiredBefore?: Date;
}

export class NoteNotSoftDeletedError extends Error {
    readonly code = "NOTE_NOT_SOFT_DELETED";

    constructor() {
        super("Only soft-deleted notes can be permanently deleted");
        this.name = "NoteNotSoftDeletedError";
    }
}

export async function permanentlyDeleteNote(
    noteId: string,
    options: PermanentDeleteOptions = {}
) {
    await connectDB();

    if (!options.expiredBefore) {
        const activeNote = await Note.exists({
            _id: noteId,
            deletedAt: null,
            ...(options.ownerId ? { user: options.ownerId } : {}),
        });

        if (activeNote) {
            throw new NoteNotSoftDeletedError();
        }
    }

    const noteFilter = options.expiredBefore
        ? {
            _id: noteId,
            deletedAt: { $ne: null },
            expiryDate: { $lte: options.expiredBefore },
            ...(options.ownerId ? { user: options.ownerId } : {}),
        }
        : {
            _id: noteId,
            deletedAt: { $ne: null },
            ...(options.ownerId ? { user: options.ownerId } : {}),
        };

    const note = await Note.findOne(noteFilter).select("_id").lean();
    if (!note) {
        return false;
    }

    const comments = await Comment.find({ note: noteId }).select("_id").lean();
    const commentIds = comments.map((comment) => comment._id);

    await Like.deleteMany({
        $or: [
            { targetId: noteId, targetType: "Note" },
            ...(commentIds.length
                ? [{ targetId: { $in: commentIds }, targetType: "Comment" }]
                : []),
        ],
    });
    await Comment.deleteMany({ note: noteId });
    await Bookmark.deleteMany({ note: noteId });
    await Repost.deleteMany({ note: noteId });
    await Notification.deleteMany({ note: noteId });

    const deletedNote = await Note.findOneAndDelete(noteFilter);
    return Boolean(deletedNote);
}
