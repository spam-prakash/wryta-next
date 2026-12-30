// POST /api/user/follow: session user will follow target user, target's username will be in request body
// DELETE /api/user/follow: session user will unfollow user, target's username will be in request body
// GET /api/user/follow: check whether session user follows target user, username will be in query (params)

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Follow from "@/models/Follow";
import { getSession } from "@/lib/session";
import { followRequestSchema, usernameSchema } from "@/lib/validation/user";

export async function POST(req: NextRequest) {
    try {
        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                following: null
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id;

        // Validate Username
        let body;

        try {
            body = await req.json();
        } catch {
            return NextResponse.json({
                success: false,
                message: "Invalid request body"
            }, { status: 400 });
        }

        const validation = followRequestSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        const username = validation.data.username.toLowerCase()

        await connectDB()

        // Find User
        const targetUser = await User.findOne(
            {
                username,
                deletedAt: null
            }
        ).select("_id").lean()

        if (!targetUser) {
            return NextResponse.json({
                success: false,
                message: "User not found"
            }, { status: 404 })
        }

        const targetUserId = targetUser._id

        // Prevent self-following
        if (sessionUserId.toString() === targetUserId.toString()) {
            return NextResponse.json({
                success: false,
                message: "You can not follow yourself"
            }, { status: 400 })
        }

        // Check whether already followed
        const isFollowedAlready = await Follow.findOne({
            follower: sessionUserId,
            following: targetUserId
        })
        if (isFollowedAlready) {
            return NextResponse.json({
                success: false,
                message: "Already followed"
            }, { status: 409 })
        }

        // Follow
        try {
            await Follow.create({
                follower: sessionUserId,
                following: targetUserId
            })
        } catch (error) {
            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === 11000
            ) {
                return NextResponse.json({
                    success: false,
                    message: "Already followed"
                }, { status: 409 })
            }
            throw error;
        }

        // Return response
        return NextResponse.json({
            success: true,
            message: "Followed Successfully"
        })

    } catch (error) {
        console.log("Follow error: ", error)
        return NextResponse.json({
            success: false,
            message: "Internal servr error"
        }, { status: 500 })
    }
}


export async function DELETE(req: NextRequest) {
    try {
        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                following: null
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id;

        // Validate Username
        let body;

        try {
            body = await req.json();
        } catch {
            return NextResponse.json({
                success: false,
                message: "Invalid request body"
            }, { status: 400 });
        }

        const validation = followRequestSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        const username = validation.data.username.toLowerCase()

        await connectDB()

        // Find User
        const targetUser = await User.findOne(
            {
                username,
                deletedAt: null
            }
        ).select("_id").lean()

        if (!targetUser) {
            return NextResponse.json({
                success: false,
                message: "User not found"
            }, { status: 404 })
        }

        const targetUserId = targetUser._id


        // Unfollow 
        const unfollow = await Follow.findOneAndDelete({
            follower: sessionUserId,
            following: targetUserId
        })

        if (!unfollow) {
            return NextResponse.json({
                success: false,
                message: "Account not followed"
            }, { status: 404 })
        }

        // Return response
        return NextResponse.json({
            success: true,
            message: "Unfollowed Successfully"
        })
    } catch (error) {
        console.log("Unfollow error: ", error)
        return NextResponse.json({
            success: false,
            message: "Internal servr error"
        }, { status: 500 })
    }
}


export async function GET(req: NextRequest) {
    try {
        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                following: null
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id;

        // Validate Username
        let username = req.nextUrl.searchParams.get("username")
        if (username === null) {
            return NextResponse.json({
                success: false,
                message: "Username is required"
            }, { status: 400 })
        }
        const validation = usernameSchema.safeParse(username)
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        username = validation.data

        await connectDB()

        // Find target user
        const targetUser = await User.findOne(
            {
                username,
                deletedAt: null
            }
        ).select("_id").lean()

        if (!targetUser) {
            return NextResponse.json({
                success: false,
                message: "User not found"
            }, { status: 404 })
        }

        const targetUserId = targetUser._id

        // Check following
        const followedDoc = await Follow.exists({
            follower: sessionUserId,
            following: targetUserId
        })

        const isFollowing = Boolean(followedDoc)

        return NextResponse.json({
            success: true,
            isFollowing: isFollowing,
            message: isFollowing ? "Following" : "Not following",
        })

    } catch (error) {
        console.log("Check following error: ", error)
        return NextResponse.json({
            success: false,
            message: "Internal servr error"
        }, { status: 500 })
    }
}