import { NextRequest, NextResponse } from "next/server";
// import { sendMail } from "@/lib/mail";
import { createOtp } from "@/lib/otp";
import { signupSchema } from "@/lib/validation/auth";
import connectDB from "@/lib/db";
import User from "@/models/User";
// import { success } from "zod";
import bcrypt from "bcryptjs";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

export async function POST(req: NextRequest)  {
  try {
    const body = await req.json()

    // Validate Incomind inputs
    const validation = signupSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json({
        success: false,
        message: validation.error.issues[0].message,
      }, { status: 400 });
    }

    const { username, email, name, password } = validation.data;


    await connectDB()

    // Check Duplicate Email and Username
    let user = await User.findOne({
      $or: [
        { email},
        { username}
      ]
    })

    if (user) {
      return NextResponse.json({
        success: false,
        error: 'A user with this email or username already exists'
      })
    }

    // Hash password
    const salt = await bcrypt.genSalt(10)
    const hashedPass = await bcrypt.hash(password, salt)

    // Create User
    user = await User.create({
      email,
      username,
      name,
      password: hashedPass,
      isVerified: false
    })

    // Generate and send OTP
    await createOtp(user.email, 'verification')

    // Return Response
    return NextResponse.json({
      success: true,
      message: "Account created. Please verify your email.",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        name: user.name,
        isVerified: user.isVerified,
        ...await getUserRelationshipStatus(user._id),
      }
    }, { status: 201 })
  } catch (error) {
    console.error("Signup Error:", error);

    if (error instanceof Error && "code" in error && error.code === 11000) {
      return NextResponse.json({
        success: false,
        message: "Email or username already exists",
      }, { status: 409 });
    }

    return NextResponse.json({
      success: false,
      message: "Something went wrong during signup",
    }, { status: 500 });
  }
}

