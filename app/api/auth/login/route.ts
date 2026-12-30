import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import connectDB from '@/lib/db'
import User from '@/models/User'
import { createSession } from '@/lib/session'
import { loginSchema } from "@/lib/validation/auth";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()

        // Validate
        const validation = loginSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        const { identifier, password } = validation.data

        await connectDB()

        // Find User
        const user = await User.findOne(
            {
                $or: [
                    { email: identifier.toLowerCase() },
                    { username: identifier.toLowerCase() },
                ],
            }
        ).select("+password")

        if (!user) {
            return NextResponse.json({
                success: false,
                message: "Invalid email, username or password",
            }, { status: 401 })
        }

        if (user.deletedAt) {
            const isPasswordValid = user.password
                ? await bcrypt.compare(password, user.password)
                : false;

            if (!isPasswordValid) {
                return NextResponse.json({
                    success: false,
                    message: "Invalid email, username or password",
                }, { status: 401 });
            }

            const canRestore = Boolean(
                user.expiryDate && user.expiryDate.getTime() > Date.now()
            );

            return NextResponse.json({
                success: false,
                code: canRestore ? "ACCOUNT_DELETED" : "ACCOUNT_EXPIRED",
                canRestore,
                message: canRestore
                    ? "This account was deleted. You can restore it before the retention period ends."
                    : "This account's restoration period has ended.",
            }, { status: 403 });
        }

        // Check Email verification
        if (!user.isVerified) {
            return NextResponse.json({
                success: false,
                message: "Please verify your email first"
            }, { status: 403 })
        }
        
        // Comapare Password
        const isPasswordValid = user.password
        ? await bcrypt.compare(password, user.password)
        : false;
        
        if (!isPasswordValid) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid email, username or password",
                },
                { status: 401 }
            );
        }

        // Create Session and set cookies
        await createSession(user._id.toString())

        return NextResponse.json(
            {
                success: true,
                message: "Login successful",
                user: {
                    id: user._id,
                    name: user.name,
                    username: user.username,
                    email: user.email,
                    ...await getUserRelationshipStatus(user._id, user._id),
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Login Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Internal server error",
            },
            { status: 500 }
        );
    }
}