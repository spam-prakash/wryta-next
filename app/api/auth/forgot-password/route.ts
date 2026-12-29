import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { createOtp } from "@/lib/otp";
import { forgotPasswordSchema } from "@/lib/validation/auth";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()

        // Validate incoming Data   
        const validation = forgotPasswordSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }

        const { email } = validation.data

        await connectDB()

        const user = await User.findOne({ email, deletedAt: null })

        // Only Verified Account can reset password

        if (user && user.isVerified) {
            await createOtp(email, 'password-reset')
        }

        // Generic response to avoid revealing registered emails
        return NextResponse.json({
            success: true,
            message: "If an eligible account exists, a password-reset OTP will be sent.",
        });
    } catch (error) {
        console.error("Forgot Password Error:", error);

        return NextResponse.json({
            success: false,
            message: "Something went wrong",
        }, { status: 500 });
    }
}