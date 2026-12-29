import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Note from "@/models/Note";
import User from "@/models/User";
import { getSession } from "@/lib/session";
import { usernameSchema } from "@/lib/validation/user";
import { noteStats } from "@/lib/noteStats";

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
                    .populate("user", "username name image")
                :
                await Note.find({
                    user: targetUserId,
                    deletedAt: null,
                    visibility: "public"
                })
                    .sort({ [sortBy]: order === "desc" ? -1 : 1 })
                    .select("user title description tags createdAt publishedAt updatedAt deletedAt visibility")
                    .populate("user", "username name image")

        const notesWithStats = await Promise.all(
            notes.map(async (note) => ({
                ...note.toObject(),
                stats: await noteStats(note._id.toString()),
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