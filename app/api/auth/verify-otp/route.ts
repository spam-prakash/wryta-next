import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { verifyOtpSchema } from "@/lib/validation/otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate Input Data
    const validation = verifyOtpSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({
        success: false,
        message: validation.error.issues[0].message
      }, { status: 400 })
    }
    const { otp, email, purpose } = validation.data;

    await connectDB()

    const user = await User.findOne({ email, deletedAt: null })
    if (!user) {
      return NextResponse.json({
        success: false,
        message: "Account not found"
      }, { status: 404 })
    }

    // Verify OTP
    const check = await verifyOtp(otp, email, purpose)

    if (!check.success) {
      return NextResponse.json({
        success: false,
        message: check.message,
      }, { status: 400 });
    }

    if(purpose==="verification"){
      await User.findOneAndUpdate(
        { _id: user._id, deletedAt: null },
        {$set :{isVerified: true}}
      )
    }

    return NextResponse.json({
      success: true,
      message: "OTP verified successfully"
    })
  } catch (error) {
    console.error("Verify OTP Error:", error);
    return NextResponse.json({
      success: false,
      message: "Something went wrong during signup",
    }, { status: 500 });
  }
}