import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { createSession } from "@/lib/session";
import { verifyOtp } from "@/lib/otp";
import { restoreAccountVerifySchema } from "@/lib/validation/auth";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

export async function POST(req: NextRequest) {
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

        const validation = restoreAccountVerifySchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message,
            }, { status: 400 });
        }

        await connectDB();

        const now = new Date();
        const identifier = validation.data.identifier.toLowerCase();
        const user = await User.findOne({
            $or: [{ email: identifier }, { username: identifier }],
            deletedAt: { $ne: null },
            expiryDate: { $gt: now },
        }).select("_id email");

        if (!user) {
            return NextResponse.json({
                success: false,
                message: "Invalid or expired restoration code",
            }, { status: 400 });
        }

        const check = await verifyOtp(
            validation.data.otp,
            user.email,
            "account-restore"
        );

        if (!check.success) {
            return NextResponse.json({
                success: false,
                message: check.message,
            }, { status: 400 });
        }

        const restoredUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                deletedAt: { $ne: null },
                expiryDate: { $gt: new Date() },
            },
            {
                $set: {
                    deletedAt: null,
                    expiryDate: null,
                },
            },
            { new: true }
        );

        if (!restoredUser) {
            return NextResponse.json({
                success: false,
                message: "The account restoration period has ended",
            }, { status: 410 });
        }

        await createSession(restoredUser._id.toString());

        return NextResponse.json({
            success: true,
            message: "Account restored successfully",
            user: {
                id: restoredUser._id,
                name: restoredUser.name,
                username: restoredUser.username,
                email: restoredUser.email,
                ...await getUserRelationshipStatus(restoredUser._id, restoredUser._id),
            },
        });
    } catch (error) {
        console.error("Verify Account Restoration Error:", error);
        return NextResponse.json({
            success: false,
            message: "Unable to restore account",
        }, { status: 500 });
    }
}
