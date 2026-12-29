import mongoose from "mongoose";
import Note from "@/models/Note";
import Follow from "@/models/Follow";
import User from "@/models/User";

export async function getUserStats(userId: string) {
    const [totalNotes, publicNotes, followersResult, followingResult] = await Promise.all([
        Note.countDocuments({
            user: userId,
            deletedAt: null
        }),

        Note.countDocuments({
            user: userId,
            visibility: "public",
            deletedAt: null
        }),

        Follow.aggregate<{ count: number }>([
            { $match: { following: new mongoose.Types.ObjectId(userId) } },
            {
                $lookup: {
                    from: User.collection.name,
                    localField: "follower",
                    foreignField: "_id",
                    as: "relatedUser",
                },
            },
            { $unwind: "$relatedUser" },
            { $match: { "relatedUser.deletedAt": null } },
            { $count: "count" },
        ]),

        Follow.aggregate<{ count: number }>([
            { $match: { follower: new mongoose.Types.ObjectId(userId) } },
            {
                $lookup: {
                    from: User.collection.name,
                    localField: "following",
                    foreignField: "_id",
                    as: "relatedUser",
                },
            },
            { $unwind: "$relatedUser" },
            { $match: { "relatedUser.deletedAt": null } },
            { $count: "count" },
        ]),
    ]);

    return {
        totalNotes,
        publicNotes,
        followers: followersResult[0]?.count ?? 0,
        following: followingResult[0]?.count ?? 0,
    };
}