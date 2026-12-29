import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Otp from "@/models/Otp";
import { createOtp } from "@/lib/otp";
import { restoreAccountRequestSchema } from "@/lib/validation/auth";

const GENERIC_RESPONSE = {
    success: true,
    message: "If this account can be restored, a verification code will be sent.",
};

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

        const validation = restoreAccountRequestSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message,
            }, { status: 400 });
        }

        await connectDB();

        const identifier = validation.data.identifier.toLowerCase();
        const user = await User.findOne({
            $or: [{ email: identifier }, { username: identifier }],
            deletedAt: { $ne: null },
            expiryDate: { $gt: new Date() },
        }).select("email");

        if (!user) {
            return NextResponse.json(GENERIC_RESPONSE);
        }

        const existingOtp = await Otp.findOne({
            email: user.email,
            purpose: "account-restore",
        });
        const cooldownMs = 60 * 1000;

        if (
            existingOtp &&
            Date.now() - existingOtp.lastSentAt.getTime() < cooldownMs
        ) {
            return NextResponse.json(GENERIC_RESPONSE);
        }

        await createOtp(user.email, "account-restore");

        return NextResponse.json(GENERIC_RESPONSE);
    } catch (error) {
        console.error("Request Account Restoration Error:", error);
        return NextResponse.json({
            success: false,
            message: "Unable to request account restoration",
        }, { status: 500 });
    }
}
