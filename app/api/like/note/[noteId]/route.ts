// PUT /api/like/note/[noteId]: likes a note
// DELETE /api/like/note/[noteId]: unlikes a note
// GET /api/like/note/[noteId]: check is liked by a particular uer

import { NextRequest, NextResponse } from "next/server";
import Like from "@/models/Like";
import Note from "@/models/Note";
import { getSession } from "@/lib/session";
import mongoose from "mongoose";
import { getNoteAccessStatus } from "@/lib/noteAccess";

interface RouteContext {
    params: Promise<{
        noteId: string
    }>
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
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
        const note = await Note.findOne(
            {
                _id: noteId,
                deletedAt: null
            }
        ).select("user visibility")

        if (!note) {
            return NextResponse.json({
                success: false,
                message: "Note not found"
            }, { status: 404 })
        }

        const noteAccessStatus = await getNoteAccessStatus(note, sessionUserId);
        if (noteAccessStatus === "owner_missing") {
            return NextResponse.json({
                success: false,
                message: "Owner does not exists"
            }, { status: 404 })
        }

        if (noteAccessStatus === "inaccessible") {
            return NextResponse.json({
                success: false,
                message: "Note is not accessible"
            }, { status: 403 })
        }

        // Like note
        await Like.findOneAndUpdate(
            {
                targetId: noteId,
                targetType: "Note",
                user: sessionUserId,
            },
            {
                $setOnInsert: {
                    targetId: noteId,
                    targetType: "Note",
                    user: sessionUserId,
                }
            },
            {
                upsert: true,
                new: true
            }
        )

        return NextResponse.json({
            success: true,
            message: "Note liked successfully"
        }, { status: 200 })
    } catch (error) {
        console.log("Like note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}


export async function DELETE(req: NextRequest, { params }: RouteContext) {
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
        const note = await Note.findOne(
            {
                _id: noteId,
                deletedAt: null
            }
        ).select("user visibility")

        if (!note) {
            return NextResponse.json({
                success: false,
                message: "Note not found"
            }, { status: 404 })
        }

        const noteAccessStatus = await getNoteAccessStatus(note, sessionUserId);
        if (noteAccessStatus === "owner_missing") {
            return NextResponse.json({
                success: false,
                message: "Owner does not exists"
            }, { status: 404 })
        }

        if (noteAccessStatus === "inaccessible") {
            return NextResponse.json({
                success: false,
                message: "Note is not accessible"
            }, { status: 403 })
        }

        // Like note
        const unLikedNote = await Like.findOneAndDelete(
            {
                targetId: noteId,
                targetType: "Note",
                user: sessionUserId,
            }
        )

        if(!unLikedNote){
            return NextResponse.json({
                success: false,
                message: "You haven't liked this note yet"
            },{status: 404})
        }

        return NextResponse.json({
            success: true,
            message: "Note unliked successfully"
        }, { status: 200 })

    } catch (error) {
        console.log("Unlike note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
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
        const note = await Note.findOne(
            {
                _id: noteId,
                deletedAt: null
            }
        ).select("_id user visibility")

        if (!note) {
            return NextResponse.json({
                success: false,
                message: "Note not found"
            }, { status: 404 })
        }

        const noteAccessStatus = await getNoteAccessStatus(note, sessionUserId);
        if (noteAccessStatus === "owner_missing") {
            return NextResponse.json({
                success: false,
                message: "Owner does not exists"
            }, { status: 404 })
        }

        if (noteAccessStatus === "inaccessible") {
            return NextResponse.json({
                success: false,
                message: "Note is not accessible"
            }, { status: 403 })
        }

        // Check like
        const likedDoc = await Like.exists({
            targetId: noteId,
            targetType: "Note",
            user: sessionUserId,
        })

        const isLiked = Boolean(likedDoc)

        return NextResponse.json({
            success: true,
            isLiked: isLiked,
            message: isLiked ? "Liked" : "Not Liked",
        })

    } catch (error) {
        console.log("Unlike note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}

