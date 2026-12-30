// GET /api/like/user: return all likes by the logged-in user

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import Like from "@/models/Like";
import { getNoteAccessStatus } from "@/lib/noteAccess";

export async function GET() {
    try {
        // Authenticate user
        const session = await getSession()
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated"
            }, { status: 401 })
        }
        const sessionUserId = session.userId._id

        // Find all note likes
        const likedDocs = await Like.find({
            user: sessionUserId,
            targetType: "Note"
        })
            .select("targetId targetType")
            .populate({
                path: "targetId",
                select: "_id title tags deletedAt visibility user",
                match: { deletedAt: null },
            })
            .sort({ _id: -1 })

        // Filter accessible notes
        const accessibleNotes = await Promise.all(
            likedDocs.map(async (like) => {
                const note = like.targetId;

                if (!note) return null;

                const accessStatus = await getNoteAccessStatus(note, sessionUserId);

                if (accessStatus !== "accessible") {
                    return null;
                }

                return note;
            })
        );

        const likedNotes = accessibleNotes.filter(Boolean);

        return NextResponse.json({
            success: true,
            message: likedNotes.length
                ? "Liked notes fetched successfully"
                : "No liked notes found",
            count: likedNotes.length,
            notes: likedNotes
        }, { status: 200 });


    } catch (error) {
        console.log("Get comments by user error : ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}