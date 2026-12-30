// PATCH /api/notes/restore/[noteId]: will restore note iff it is already softly deleted

import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Note from "@/models/Note";
import { getSession } from "@/lib/session";
import mongoose from "mongoose";

interface RouteContext {
    params: Promise<{
        noteId: string
    }>;
}

const RETENTION_DAYS = 30

export async function PATCH(req: NextRequest, { params }: RouteContext) {
    try {

        const { noteId } = await params
        if (!mongoose.isValidObjectId(noteId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid note ID"
            }, { status: 400 });
        }

        await connectDB()

        // Authenticate user
        const session = await getSession()
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated"
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id


        // Restore note
        const restoredNote = await Note.findOneAndUpdate(
            {
                _id: noteId,
                user: sessionUserId,
                deletedAt: { $ne: null },
                expiryDate: { $gt: new Date() }
            },
            {
                $set: {
                    deletedAt: null,
                    expiryDate: null
                }
            },
            {
                new: true,
                runValidators: true
            }
        )

        if (!restoredNote) {
            return NextResponse.json({
                success: false,
                message: "Note not found or retention period expired"
            }, { status: 404 })
        }

        // Return response
        return NextResponse.json({
            success: true,
            message: "Note restored successfully"
        }, { status: 200 })

    } catch (error) {
        console.log("Restore note error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}