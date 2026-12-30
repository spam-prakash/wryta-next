// GET /api/notes/[noteId]: will return a note if public or private by noteId, will also check if it is fetched by note owner if yes then can return private notes also

import { NextRequest, NextResponse } from "next/server";
import { getNoteStats } from "@/lib/noteStats";
import Note from "@/models/Note";
import { getSession } from "@/lib/session";
import connectDB from "@/lib/db";
import { updateNoteSchema } from "@/lib/validation/note";
import mongoose from "mongoose";
import Like from "@/models/Like";
import { getUserRelationshipStatus } from "@/lib/userRelationship";
import { getNoteAccessStatus } from "@/lib/noteAccess";

interface RouteContext {
    params: Promise<{
        noteId: string;
    }>;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
    try {

        const { noteId } = await params
        if (!mongoose.isValidObjectId(noteId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid note ID",
            }, { status: 400 });
        }

        // Authentication needed for private notes
        const session = await getSession()
        const sessionUserId = session?.userId?._id?.toString()


        // Find note
        const note = await Note.findOne(
            {
                _id: noteId,
                deletedAt: null
            }
        )
            .select("user title description tags createdAt publishedAt updatedAt deletedAt visibility")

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

        await note.populate("user", "_id name username image");

        const stats = await getNoteStats(noteId.toString())

        const isLiked = sessionUserId
            ? await Like.exists({
                targetId: noteId,
                targetType: "Note",
                user: sessionUserId,
            })
            : false;

        // Return note
        return NextResponse.json({
            success: true,
            message: "Note fetched successfully",
            notes: {
                ...note.toObject(),
                user: {
                    ...note.toObject().user,
                    ...await getUserRelationshipStatus(note.user._id, sessionUserId),
                },
                stats,
                isLiked: Boolean(isLiked)
            }
        })

    } catch (error) {
        console.log("Get note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}


export async function PATCH(req: NextRequest, { params }: RouteContext) {
    try {

        const { noteId } = await params
        if (!mongoose.isValidObjectId(noteId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid note ID",
            }, { status: 400 });
        }

        await connectDB()

        // Validate incoming data
        const body = await req.json()
        const validation = updateNoteSchema.safeParse(body)
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        const updateData = validation.data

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

        const noteToUpdate = await Note.findOne({
            _id: noteId,
            user: sessionUserId,
            deletedAt: null,
        }).select("visibility");

        if (!noteToUpdate) {
            return NextResponse.json({
                success: false,
                message: "Note does not exist",
            }, { status: 404 });
        }

        const now = new Date();
        const nextVisibility = updateData.visibility ?? noteToUpdate.visibility;
        const publishedAt = nextVisibility === "public" ? now : null;

        const updatedNote = await Note.findOneAndUpdate(
            {
                _id: noteId,
                user: sessionUserId,
                deletedAt: null
            },
            {
                $set: {
                    ...updateData,
                    modifiedAt: now,
                    publishedAt,
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).populate("user", "_id username name image")

        if (!updatedNote) {
            return NextResponse.json({
                success: false,
                message: "Note does not exists"
            }, { status: 404 })
        }

        const updatedNoteData = updatedNote.toObject();
        return NextResponse.json({
            success: true,
            message: "Note updated",
            note: {
                ...updatedNoteData,
                user: {
                    ...updatedNoteData.user,
                    ...await getUserRelationshipStatus(sessionUserId, sessionUserId),
                },
            },
        }, { status: 200 })



    } catch (error) {
        console.log("Update note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
    try {
        const { noteId } = await params
        await connectDB()

        //Authenticate User
        const session = await getSession()
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated"
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id

        // Find note and delete
        const deletedNote = await Note.findOneAndUpdate(
            {
                _id: noteId,
                user: sessionUserId,
                deletedAt: null
            },
            {
                $set: {
                    deletedAt: new Date(),
                    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }
            },
            {
                new: true
            }
        )

        if (!deletedNote) {
            return NextResponse.json({
                success: false,
                message: "Note does not exists"
            }, { status: 404 })
        }

        return NextResponse.json({
            success: true,
            message: "Note deleted successfully"
        })

    } catch (error) {
        console.log("Add note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}