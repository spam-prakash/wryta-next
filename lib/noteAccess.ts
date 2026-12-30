import type { Types } from "mongoose";
import User from "@/models/User";
import type { INote } from "@/models/Note";

type UserId = string | Types.ObjectId;

export type NoteAccessStatus =
    | "owner_missing"
    | "inaccessible"
    | "accessible";

export async function getNoteAccessStatus(
    note: Pick<INote, "user" | "visibility">,
    userId?: UserId | null
): Promise<NoteAccessStatus> {
    const ownerExists = await User.exists({
        _id: note.user,
        deletedAt: null,
    });

    if (!ownerExists) {
        return "owner_missing";
    }

    const isPublicOrUnlisted =
        note.visibility === "public" ||
        note.visibility === "unlisted";
    const isOwner =
        userId != null &&
        note.user.toString() === userId.toString();

    return isOwner || isPublicOrUnlisted
        ? "accessible"
        : "inaccessible";
}
