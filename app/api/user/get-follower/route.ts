import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Follow from "@/models/Follow";
import { usernameSchema } from "@/lib/validation/user";
import { getSession } from "@/lib/session";

export async function GET(req: NextRequest) {
    try {

        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                followers: null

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
                followers: null
            }, { status: 404 })
        }

        const userId = user._id;

        // Get followers
        const follows = await Follow.find({
            following: userId,
        })
            .select("follower _id")
            .populate({
                path: "follower",
                select: "username name image deletedAt",
                match: { deletedAt: null },
            })
            .lean();

        const followers = follows
            .map(({ follower }) => follower)
            .filter(Boolean)


        // Return count and followers
        return NextResponse.json({
            success: true,
            message: "Followers data fetched successfully",
            count: followers.length,
            followers,
        }, { status: 200 })


    } catch (error) {
        console.log("Get Follower Error ", error)
        return NextResponse.json({
            success: false,
            message: "Internal Server Error",
            count: null,
            followers: null
        }, { status: 500 })
    }
}