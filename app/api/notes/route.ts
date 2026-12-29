import { NextResponse } from "next/server";
import Note from "@/models/Note";
import { getSession } from "@/lib/session";
import { noteStats } from "@/lib/noteStats";
import { createNoteSchema } from "@/lib/validation/note";

export async function GET() {
    try {
        // Authenticate User
        const session = await getSession()

        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                count: null,
                followers: null

            }, { status: 401 })
        }

        // Get all public notes
        const notes = await Note.find({
            visibility: "public",
            deletedAt: null
        })
            .sort({ publishedAt: -1, _id: -1 })
            .select("user title description tags createdAt publishedAt updatedAt deletedAt visibility")
            .populate({
                path: "user",
                select: "username name image",
                match: { deletedAt: null }
            })

        const notesWithActiveOwners = notes.filter((note) => note.user)
        const notesWithStats = await Promise.all(
            notesWithActiveOwners.map(async (note) => ({
                ...note.toObject(),
                stats: await noteStats(note._id.toString())
            }))
        )

        // Return response
        return NextResponse.json({
            success: true,
            message: "Public notes fetched successfully",
            notes: notesWithStats
        }, { status: 200 })

    } catch (error) {
        console.log("Get all notes Error ", error)
        return NextResponse.json({
            success: false,
            message: "Internal Server Error"
        }, { status: 500 })
    }
}

export async function POST(req: Request) {
    try {
        let body: unknown;
        try {
            body = await req.json();
        } catch {
            return NextResponse.json({
                success: false,
                message: "Request body must be valid JSON",
            }, { status: 400 });
        }

        const validation = createNoteSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message,
            }, { status: 400 });
        }

        const session = await getSession();
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
            }, { status: 401 });
        }

        const publishedAt = validation.data.visibility === "public"
            ? new Date()
            : null;

        const note = await Note.create({
            ...validation.data,
            user: session.userId._id,
            publishedAt,
        });

        await note.populate("user", "username name image");

        return NextResponse.json({
            success: true,
            message: "Note created successfully",
            note,
        }, { status: 201 });
    } catch (error) {
        console.error("Create note error:", error);
        return NextResponse.json({
            success: false,
            message: "Internal server error",
        }, { status: 500 });
    }
}