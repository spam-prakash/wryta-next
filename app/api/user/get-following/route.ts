// GET /api/user/get-following: will return all users a particular user is following

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Follow from "@/models/Follow";
import { usernameSchema } from "@/lib/validation/user";
import { getSession } from "@/lib/session";
import type { Types } from "mongoose";
import type { IUser } from "@/models/User";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

type PopulatedUser = Pick<IUser, "name" | "username" | "image" | "deletedAt"> & {
    _id: Types.ObjectId;
};

export async function GET(req: NextRequest) {
    try {
        // Authenticate user
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                users: null
            }, { status: 401 })
        }

        // Validate username
        let username = req.nextUrl.searchParams.get("username")
        const validation = usernameSchema.safeParse(username)
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        username = validation.data

        await connectDB()
        // Find user
        const user = await User.findOne(
            {
                username,
                deletedAt: null
            }
        ).select("_id").lean()

        if (!user) {
            return NextResponse.json({
                success: false,
                message: "User not found",
                count: null,
                users: null
            }, { status: 404 })
        }

        const userId = user._id

        // Get Following
        const follows = await Follow.find({
            follower: userId
        })
            .select("following _id")
            .populate<{ following: PopulatedUser | null }>({
                path: "following",
                select: "username name image deletedAt",
                match: { deletedAt: null },
            })
            .lean()
            .sort({ _id: -1 });

        const users = await Promise.all(
            follows
                .map(({ following }) => following)
                .filter((following): following is PopulatedUser => following !== null)
                .map(async (followedUser) => ({
                    ...followedUser,
                    ...await getUserRelationshipStatus(followedUser._id, session.userId._id),
                }))
        );

        // Return count and following
        return NextResponse.json({
            success: true,
            message: "Following data fetched successfully",
            count: users.length,
            users
        })
    } catch (error) {
        console.log("Get following error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error",
            count: null,
            users: null
        }, { status: 500 })
    }
}