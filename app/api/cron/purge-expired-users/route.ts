import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { permanentlyDeleteUser } from "@/lib/services/permanentlyDeleteUser";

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
        const expiredUsers = await User.find({
            deletedAt: { $ne: null },
            expiryDate: { $lte: now },
        })
            .select("_id")
            .sort({ expiryDate: 1 })
            .limit(BATCH_SIZE)
            .lean();

        let deletedCount = 0;

        for (const user of expiredUsers) {
            const deleted = await permanentlyDeleteUser(user._id.toString(), now);
            if (deleted) deletedCount += 1;
        }

        return NextResponse.json({
            success: true,
            processed: expiredUsers.length,
            deleted: deletedCount,
            moreMayRemain: expiredUsers.length === BATCH_SIZE,
        });
    } catch (error) {
        console.error("Expired user cleanup error:", error);
        return NextResponse.json(
            { success: false, message: "Expired user cleanup failed" },
            { status: 500 }
        );
    }
}
