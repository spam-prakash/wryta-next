// GET /api/user/[username]: get user details by username

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { usernameSchema } from "@/lib/validation/user";
import { getSession } from "@/lib/session";
import { getUserStats } from "@/lib/userStats";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

interface RouteContext {
    params: Promise<{
        username: string;
    }>;
}

export async function GET(
    req: NextRequest,
    { params }: RouteContext
) {
    try {
        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                user: null
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id

        // Validate Username
        let { username } = await params
        const validation = usernameSchema.safeParse(username)
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        username = validation.data

        await connectDB()

        // Find User
        const user = await User.findOne(
            {
                username,
                deletedAt: null
            }
        ).select("_id name username bio image")

        if (!user) {
            return NextResponse.json({
                success: false,
                message: "User not found",
                user: null
            }, { status: 404 })
        }
        const userId = user._id

        // Get user stats: Notes, Followers, Following
        const stats = await getUserStats(userId.toString());

        // Return User
        return NextResponse.json({
            success: true,
            message: "User profile fetched successfully",
            user:{
                ...user.toObject(),
                ...await getUserRelationshipStatus(user._id, sessionUserId)
            },
            stats
        }, { status: 200 })

    } catch (error) {
        console.error("Get User Profile Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Internal server error",
            },
            { status: 500 }
        );
    }
}