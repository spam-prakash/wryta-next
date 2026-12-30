// GET /api/like/note/[noteId]/users: all users who liked a note

import { NextRequest, NextResponse } from "next/server";
import Like from "@/models/Like";
import type { IUser } from "@/models/User";
import Note from "@/models/Note";
import { getSession } from "@/lib/session";
import mongoose, { type HydratedDocument } from "mongoose";
import { getUserRelationshipStatus } from "@/lib/userRelationship";
import { getNoteAccessStatus } from "@/lib/noteAccess";

interface RouteContext {
    params: Promise<{
        noteId: string
    }>
}

export async function GET(req: NextRequest, { params }: RouteContext) {
    try {
        const { noteId } = await params

        if (!mongoose.isValidObjectId(noteId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid note ID",
            }, { status: 400 });
        }

        // Authenticate user
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                user: null
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id

        // Find note
        const note = await Note.findOne({
            _id: noteId,
            deletedAt: null
        }).select("user visibility");

        if (!note) {
            return NextResponse.json({
                success: false,
                message: "Note not found"
            }, { status: 404 });
        }

        const noteAccessStatus = await getNoteAccessStatus(note, sessionUserId);
        if (noteAccessStatus === "owner_missing") {
            return NextResponse.json({
                success: false,
                message: "Note owner does not exist"
            }, { status: 404 });
        }

        if (noteAccessStatus === "inaccessible") {
            return NextResponse.json({
                success: false,
                message: "Note is not accessible"
            }, { status: 403 });
        }

        // Find users
        const likes = await Like.find({
            targetId: noteId,
            targetType: "Note",
        })
            .select("user _id")
            .populate<{ user: HydratedDocument<IUser> | null }>({
                path: "user",
                select: "_id username name image",
                match: { deletedAt: null },
            })
            .sort({ _id: -1 });

        const likedUsers = await Promise.all(
            likes.map(({ user }) => user)
                .filter((user): user is HydratedDocument<IUser> => user !== null)
                .map(async (user) => ({
                    ...user.toObject(),
                    ...await getUserRelationshipStatus(user._id, sessionUserId),
                }))
        )


        // Return users
        return NextResponse.json({
            success: true,
            message: "All users fetched successfully",
            count: likedUsers.length,
            users: likedUsers
        })

    } catch (error) {
        console.log("Users like assocated to a note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}