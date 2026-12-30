// GET /api/notes/user/[username]: will return public notes if asked by diff user and will return all notes if asked by the same user

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Note from "@/models/Note";
import User from "@/models/User";
import { getSession } from "@/lib/session";
import { usernameSchema } from "@/lib/validation/user";
import { getNoteStats } from "@/lib/noteStats";
import Like from "@/models/Like";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

interface RouteContext {
    params: Promise<{
        username: string
    }>
}

export async function GET(req: NextRequest, { params }: RouteContext) {
    try {
        let { username } = await params
        const searchParams = req.nextUrl.searchParams;
        const sortBy = searchParams.get("sortBy") || "createdAt";
        const order = searchParams.get("order") || "desc";
        if (order !== "asc" && order !== "desc") {
            return NextResponse.json({
                success: false,
                message: "Order must be either 'asc' or 'desc'"
            }, { status: 400 })
        }

        await connectDB()
        // Validate username
        const validation = usernameSchema.safeParse(username)
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        username = validation.data.toLowerCase()

        // Authenticate user
        const session = await getSession()
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated"
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id

        // Get user details
        const user = await User.findOne(
            {
                username,
                deletedAt: null
            }
        ).select("_id name username image").lean()
        if (!user) {
            return NextResponse.json({
                success: false,
                message: "User does not exists"
            }, { status: 404 })
        }
        const targetUserId = user._id

        // Get public notes for diffrent user
        const notes =
            sessionUserId.toString() === targetUserId.toString()
                ?
                await Note.find({
                    user: targetUserId,
                    deletedAt: null
                })
                    .sort({ [sortBy]: order === "desc" ? -1 : 1 })
                    .select("user title description tags createdAt publishedAt updatedAt deletedAt visibility")
                    .populate("user", "_id username name image")
                :
                await Note.find({
                    user: targetUserId,
                    deletedAt: null,
                    visibility: "public"
                })
                    .sort({ [sortBy]: order === "desc" ? -1 : 1 })
                    .select("user title description tags createdAt publishedAt updatedAt deletedAt visibility")
                    .populate("user", "_id username name image")
            // const targetUserId

        const notesWithStats = await Promise.all(
            notes.map(async (note) => ({
                ...note.toObject(),
                stats: await getNoteStats(note._id.toString()),
                user: {
                    ...note.toObject().user,
                    ...await getUserRelationshipStatus(note.user._id, sessionUserId),
                },
                isLiked: Boolean(await Like.findOne({
                    targetId: note._id,
                    targetType: "Note",
                    user: sessionUserId,
                }))
            }))
        );


        return NextResponse.json({
            success: true,
            message: "Notes fetched successfully",
            notes: notesWithStats
        })

    } catch (error) {
        console.log("Get user's note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}