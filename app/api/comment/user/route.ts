// GET /api/comment/user: return all comments by the logged-in user

import { NextRequest, NextResponse } from "next/server";
import User from "@/models/User";
import { getSession } from "@/lib/session";
import Comment from "@/models/Comment";



export async function GET(req: NextRequest) {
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

        // Find all comments
        const commentDocs = await Comment.find({
            user: sessionUserId,
            isDeleted: false
        })
            .populate("note", "_id title tags")

        const comments = commentDocs.map((comment) => comment)

                return NextResponse.json({
            success: true,
            message: comments.length
                ? "Comments notes fetched successfully"
                : "No comments",
            comments
        })

    } catch (error) {
        console.log("Get comments by user error : ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}