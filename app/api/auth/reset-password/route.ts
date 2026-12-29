import { NextRequest, NextResponse } from "next/server";
import User from "@/models/User";
import connectDB from "@/lib/db";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { verifyOtp } from "@/lib/otp";
import bcrypt from "bcryptjs";
import { revokeAllSessions } from "@/lib/session";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()

        // Validate
        const validation = resetPasswordSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }

        const { email, newPassword, otp } = validation.data

        await connectDB()

        const check = await verifyOtp(otp, email, 'password-reset')

        if (!check.success) {
            return NextResponse.json({
                success: false,
                message: check.message
            }, { status: 400 })
        }

        // Hash new password
        const hashedPass = await bcrypt.hash(newPassword, 10)

        // Update User password
        const user = await User.findOneAndUpdate(
            { email, isVerified: true, deletedAt: null },
            { $set: { password: hashedPass } },
            { new: true }
        )

        if (!user) {
            return NextResponse.json({
                success: false,
                message: "Account Not Found"
            }, { status: 404 })
        }

        await revokeAllSessions(user._id.toString());

        return NextResponse.json({
            success: true,
            message: "Password reset succesfully"
        })
    } catch (error) {
        console.error("Reset Password Error:", error);

        return NextResponse.json({
            success: false,
            message: "Something went wrong",
        }, { status: 500 });
    }

}