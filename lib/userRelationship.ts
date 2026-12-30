import type { Types } from "mongoose";
import Follow from "@/models/Follow";

type UserId = string | Types.ObjectId;

export async function getUserRelationshipStatus(
    userId: UserId,
    sessionUserId?: UserId | null
) {
    const isCurrentUser =
        sessionUserId != null &&
        userId.toString() === sessionUserId.toString();
    const isFollowing =
        sessionUserId != null && !isCurrentUser
            ? Boolean(await Follow.exists({
                follower: sessionUserId,
                following: userId,
            }))
            : false;

    return { isCurrentUser, isFollowing };
}
