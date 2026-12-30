// PATCH /api/comment/commentId: will update comment, Autherization needed, isEdited: true
// DELETE /api/comment/commentId: will delete comment, ony the content, content="", Autherization needed, isDeleted: true

import { NextRequest, NextResponse } from "next/server";
import Comment from "@/models/Comment";
import { getSession } from "@/lib/session";
import connectDB from "@/lib/db";
import mongoose from "mongoose";
import { updateCommentSchema } from "@/lib/validation/comment";

interface RouteContext {
    params: Promise<{
        commentId: string
    }>
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
    try {
        const { commentId } = await params
        await connectDB()

        if (!mongoose.isValidObjectId(commentId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid comment ID",
            }, { status: 400 });
        }

        // Validate request body
        let body: unknown;
        try {
            body = await req.json();
        } catch (error) {
            if (error instanceof SyntaxError) {
                return NextResponse.json({
                    success: false,
                    message: "Invalid JSON request body",
                }, { status: 400 });
            }
            throw error;
        }

        const validation = updateCommentSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message,
            }, { status: 400 });
        }
        const { content } = validation.data;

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

        // Find and update comment
        const updatedComment = await Comment.findOneAndUpdate(
            {
                _id: commentId,
                user: sessionUserId,
                isDeleted: false
            },
            {
                $set: {
                    content: content,
                    isEdited: true
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        )

        if (!updatedComment) {
            return NextResponse.json({
                success: false,
                message: "Comment does not exists"
            }, { status: 404 })
        }

        // Return response and updated comment
        return NextResponse.json({
            success: true,
            message: "Comment edited",
            updatedComment
        }, { status: 200 })

    } catch (error) {
        console.log("Edit comment error : ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}

export async function DELETE(req: NextRequest, {params}: RouteContext) {
    try {
        const { commentId } = await params
        await connectDB()

        if (!mongoose.isValidObjectId(commentId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid comment ID",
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

        // Find and delete comment
        const deletedComment = await Comment.findOneAndUpdate(
            {
                _id: commentId,
                user: sessionUserId,
                isDeleted: false
            },
            {
                $set: {
                    isDeleted: true
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        )

        if (!deletedComment) {
            return NextResponse.json({
                success: false,
                message: "Comment does not exists"
            }, { status: 404 })
        }

        // Return response and updated comment
        return NextResponse.json({
            success: true,
            message: "Comment deleted successfully",
            deletedComment: {
                ...deletedComment.toObject(),
                content: "",
            },
        }, { status: 200 })

    } catch (error) {
        console.log("Delete comment error : ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}