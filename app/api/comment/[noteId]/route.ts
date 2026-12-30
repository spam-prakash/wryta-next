// POST /api/comment/[noteId]: add a comment user a note or under a parent comment, noteId from params, optional commentId from query and content througn req body

// GET /api/comment/[commrntId]: Get all comments under a mote

import { NextRequest, NextResponse } from "next/server";
import Comment from "@/models/Comment";
import connectDB from "@/lib/db";
import { getSession } from "@/lib/session";
import mongoose, { type Types } from "mongoose";
import type { IUser } from "@/models/User";
import Note from "@/models/Note";
import { getUserRelationshipStatus } from "@/lib/userRelationship";
import { getNoteAccessStatus } from "@/lib/noteAccess";
import { createCommentSchema } from "@/lib/validation/comment";

type PopulatedCommentUser = Pick<IUser, "name" | "username" | "image"> & {
    _id: Types.ObjectId;
};

interface RouteContext {
    params: Promise<{
        noteId: string
    }>
}

export async function POST(req: NextRequest, { params }: RouteContext) {
    try {
        const { noteId } = await params
        await connectDB()

        if (!mongoose.isValidObjectId(noteId)) {
            return NextResponse.json({
                success: false,
                message: "Invalid note ID",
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

        const validation = createCommentSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message,
            }, { status: 400 });
        }
        const { content, parentComment } = validation.data;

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

        // Validate parent comment if replying
        let validatedParentComment = null;

        if (parentComment) {
            const parent = await Comment.findOne({
                _id: parentComment,
                note: noteId,
                isDeleted: false,
            }).select("_id parentComment");

            if (!parent) {
                return NextResponse.json({
                    success: false,
                    message: "Parent comment not found or unavailable",
                }, { status: 404 });
            }

            if (parent.parentComment) {
                const topLevelParent = await Comment.findOne({
                    _id: parent.parentComment,
                    note: noteId,
                    parentComment: null,
                    isDeleted: false,
                }).select("_id");

                if (!topLevelParent) {
                    return NextResponse.json({
                        success: false,
                        message: "Parent comment not found or unavailable",
                    }, { status: 404 });
                }

                validatedParentComment = topLevelParent._id;
            } else {
                validatedParentComment = parent._id;
            }
        }

        // Create comment
        const comment = await Comment.create({
            note: noteId,
            user: sessionUserId,
            parentComment: validatedParentComment,
            content,
        });

        return NextResponse.json({
            success: true,
            message: validatedParentComment
                ? "Reply added successfully"
                : "Comment added successfully",
            comment,
        }, { status: 201 });


    } catch (error) {
        console.log("Add comment error : ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}


export async function GET(req: NextRequest, { params }: RouteContext) {
    try {
        const { noteId } = await params
        await connectDB()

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

        // Get Comments
        const commentDocs = await Comment.find({ note: noteId })
            .select("_id note user parentComment content isEdited isDeleted createdAt updatedAt")
            .populate<{ user: PopulatedCommentUser | null }>({
                path: "user",
                select: "username name image",
                match: { deletedAt: null },
            })
            .lean()
            .sort({ _id: -1 });

        // Group replies by their top-level parent
        const repliesMap = new Map<string, typeof commentDocs>();

        for (const comment of commentDocs) {
            if (comment.parentComment) {
                const parentId = comment.parentComment.toString();

                if (!repliesMap.has(parentId)) {
                    repliesMap.set(parentId, []);
                }

                repliesMap.get(parentId)!.push(comment);
            }
        }

        // Build top-level comments with their replies
        const comments = await Promise.all(
            commentDocs
                .filter(comment => !comment.parentComment)
                .map(async comment => {
                const replies = (repliesMap.get(comment._id.toString()) || [])
                    .sort(
                        (a, b) =>
                            (a.createdAt?.getTime() ?? 0) -
                            (b.createdAt?.getTime() ?? 0)
                    );

                return {
                    ...comment,
                    user: comment.user
                        ? {
                            ...comment.user,
                            ...await getUserRelationshipStatus(comment.user._id, sessionUserId),
                        }
                        : null,

                    // Never expose deleted comment content
                    content: comment.isDeleted ? "" : comment.content,

                    replies: await Promise.all(replies.map(async reply => ({
                        ...reply,
                        user: reply.user
                            ? {
                                ...reply.user,
                                ...await getUserRelationshipStatus(reply.user._id, sessionUserId),
                            }
                            : null,
                        content: reply.isDeleted ? "" : reply.content,
                    }))),
                };
                })
        );

        // Return comments
        return NextResponse.json({
            success: true,
            message: "Comments fetched successfully",
            count: commentDocs.filter(
                comment => !comment.isDeleted && comment.user !== null
            ).length,
            comments,
        }, { status: 200 });
    } catch (error) {
        console.log("Get comments error : ", error)

        return NextResponse.json({
            success: false,
            message: "Internal server error"
        }, { status: 500 })
    }
}