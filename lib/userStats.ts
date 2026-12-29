import Note from "@/models/Note";
import Follow from "@/models/Follow";

export async function getUserStats(userId: string) {
    const [totalNotes, publicNotes, followers, following] = await Promise.all([
        Note.countDocuments({
            user: userId,
            deletedAt: null
        }),

        Note.countDocuments({
            user: userId,
            visibility: "public",
            deletedAt: null
        }),

        Follow.countDocuments({
            following: userId
        }),

        Follow.countDocuments({
            follower: userId
        })
    ]);

    return {
        totalNotes,
        publicNotes,
        followers,
        following
    };
}