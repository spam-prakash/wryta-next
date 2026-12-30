// GET /api/user/get-follower: will return all followers of a particular user

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User, { type IUser } from "@/models/User";
import Follow from "@/models/Follow";
import { usernameSchema } from "@/lib/validation/user";
import { getSession } from "@/lib/session";
import type { Types } from "mongoose";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

type PopulatedUser = Pick<IUser, "name" | "username" | "image" | "deletedAt"> & {
    _id: Types.ObjectId;
};

export async function GET(req: NextRequest) {
    try {

        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                users: null

            }, { status: 401 })
        }

        // Validate Username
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

        const userId = user._id;

        // Get followers
        const follows = await Follow.find({
            following: userId,
        })
            .select("follower _id")
            .populate<{ follower: PopulatedUser | null }>({
                path: "follower",
                select: "username name image deletedAt",
                match: { deletedAt: null },
            })
            .lean()
            .sort({ _id: -1 });

        const users = await Promise.all(
            follows
                .map(({ follower }) => follower)
                .filter((follower): follower is PopulatedUser => follower !== null)
                .map(async (follower) => ({
                    ...follower,
                    ...await getUserRelationshipStatus(follower._id, session.userId._id),
                }))
        );

        // Return count and followers
        return NextResponse.json({
            success: true,
            message: "Followers data fetched successfully",
            count: users.length,
            users,
        }, { status: 200 })


    } catch (error) {
        console.log("Get Follower Error ", error)
        return NextResponse.json({
            success: false,
            message: "Internal Server Error",
            count: null,
            users: null
        }, { status: 500 })
    }
}