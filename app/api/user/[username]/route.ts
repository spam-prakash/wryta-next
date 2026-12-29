import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { usernameSchema } from "@/lib/validation/user";
import { getSession } from "@/lib/session";
import Follow from "@/models/Follow";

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

        connectDB()

        // Find User
        const user = await User.findOne(
            { username }
        ).select("name username accountPrivacy bio image")

        if (!user) {
            return NextResponse.json({
                success: false,
                message: "User not found",
                user: null
            }, { status: 404 })
        }
        const userId = user._id

        // Count Followers
        const followersCount = await Follow.countDocuments({
            status: "accepted",
            following: userId
        })

        // Count Following
        const followingCount = await Follow.countDocuments({
            status: "accepted",
            follower: userId
        })

        // Return User
        return NextResponse.json({
            success: true,
            message: "User profile fetched successfully",
            user: {
                ...user.toObject(),
                followersCount,
                followingCount,
            },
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