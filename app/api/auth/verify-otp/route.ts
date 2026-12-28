import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { sendMail } from "@/lib/mail";
import { verifyOtpSchema } from "@/lib/validation/otp";
import { success } from "zod";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate Input Data
    const validation = verifyOtpSchema.safeParse(body)

    if (!validation.success) {
      return {
        success: false,
        message: validation.error.issues[0].message
      }
    }
    const { otp, email, purpose } = validation.data;

    // Verify OTP
    const check = await verifyOtp(otp, email, purpose)

    if (!check.success) {
      return NextResponse.json({
        success: false,
        message: check.message,
      }, { status: 400 });
    }

    await connectDB()

    if(purpose==="verification"){
      await User.findOneAndUpdate(
        {email},
        {$set :{isVerified: true}}
      )
    }

    return NextResponse.json({
      success: true,
      message: "OTP verified successfully"
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      message: "Something went wrong during signup",
      error
    }, { status: 500 });
  }
}