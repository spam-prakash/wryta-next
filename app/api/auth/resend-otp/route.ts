import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Otp from "@/models/Otp";
import { resendOtpSchema } from "@/lib/validation/auth";
import { createOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()

        // Validate Incomind inputs
        const validation = resendOtpSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message,
            }, { status: 400 });
        }

        const { email, purpose } = validation.data;

        await connectDB()

        // Verify User Record
        const user = await User.findOne({ email, deletedAt: null })
        if (!user) {
            return NextResponse.json({
                success: false,
                message: "Email does not exists"
            }, { status: 404 })
        }

        if (purpose === "verification" && user.isVerified) {
            return NextResponse.json({
                success: false,
                message: "Accont is already Verified"
            })
        }

        // Verify OTP Record
        const existingOtp = await Otp.findOne({ email, purpose })

        if (existingOtp) {
            const cooldown = 60 * 1000
            const timePassed = Date.now() - existingOtp.lastSentAt.getTime()

            if (timePassed < cooldown) {
                const remaining = Math.ceil((cooldown - timePassed) / 1000);
                return NextResponse.json({
                    success: false,
                    message: `Please wait ${remaining} seconds before requesting another OTP`
                }, { status: 429 })
            }
        }


        // Create new OTP
        await createOtp(email, purpose)

        return NextResponse.json({
            success: true,
            message: "OTP Sent"
        })

    } catch (error) {
        console.error("Resend OTP Error:", error);
        return NextResponse.json({
            success: false,
            message: "Something went wrong during signup",
        }, { status: 500 });
    }
}