// DELETE /api/notes/permanent-delete/[noteId]: will delete note and its related records in other collection iff it is alredy softly deleted

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import mongoose from "mongoose";
import {
    NoteNotSoftDeletedError,
    permanentlyDeleteNote,
} from "@/lib/services/permanentlyDeleteNote";

interface RouteContext {
    params: Promise<{
        noteId: string;
    }>;
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
    try {
        const { noteId } = await params
        if (!mongoose.isValidObjectId(noteId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid note ID"
            }, { status: 400 });
        }
        // Authenticate user
        const session = await getSession()
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated"
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id

        const noteDeleted = await permanentlyDeleteNote(noteId, {
            ownerId: sessionUserId.toString(),
        });

        if (!noteDeleted) {
            return NextResponse.json({
                success: false,
                message: "Deleted note not found"
            }, { status: 404 });
        }

        // Return response
        return NextResponse.json({
            success: true,
            message: "Note deleted successfully"
        }, { status: 200 })

    } catch (error) {
        if (error instanceof NoteNotSoftDeletedError) {
            return NextResponse.json({
                success: false,
                code: error.code,
                message: error.message,
            }, { status: 409 });
        }

        console.log("Permanent delete error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}