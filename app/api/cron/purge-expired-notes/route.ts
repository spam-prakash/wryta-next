import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Note from "@/models/Note";
import { permanentlyDeleteNote } from "@/lib/services/permanentlyDeleteNote";

const BATCH_SIZE = 100;

export async function GET(req: NextRequest) {
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
        console.error("CRON_SECRET is not configured");
        return NextResponse.json(
            { success: false, message: "Cron is not configured" },
            { status: 500 }
        );
    }

    if (req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    try {
        await connectDB();

        const now = new Date();
        const expiredNotes = await Note.find({
            deletedAt: { $ne: null },
            expiryDate: { $lte: now },
        })
            .select("_id")
            .sort({ expiryDate: 1 })
            .limit(BATCH_SIZE)
            .lean();

        let deletedCount = 0;

        for (const note of expiredNotes) {
            const deleted = await permanentlyDeleteNote(note._id.toString(), {
                expiredBefore: now,
            });
            if (deleted) deletedCount += 1;
        }

        return NextResponse.json({
            success: true,
            processed: expiredNotes.length,
            deleted: deletedCount,
            moreMayRemain: expiredNotes.length === BATCH_SIZE,
        });
    } catch (error) {
        console.error("Expired note cleanup error:", error);
        return NextResponse.json(
            { success: false, message: "Expired note cleanup failed" },
            { status: 500 }
        );
    }
}
