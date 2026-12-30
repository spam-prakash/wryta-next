// PATCH /api/user/update: will update data for the session user, data will be from request body

import { NextRequest, NextResponse } from "next/server";
import User from "@/models/User";
import { updateProfileSchema } from "@/lib/validation/user";
import { getSession } from "@/lib/session";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

export async function PATCH(req: NextRequest) {
    try {
        // Authenticate user
        const session = await getSession()

        if (!session) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated"
            }, { status: 401 })
        }

        // Get authenticated user ID
        const userId = session.userId._id
        if (!userId) {
            return NextResponse.json({
                success: false,
                message: "Usr not found"
            }, { status: 404 })
        }

        // Validate Request Body
        let body;

        try {
            body = await req.json();
        } catch {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid or empty JSON body",
                },
                { status: 400 }
            );
        }

        const validation = updateProfileSchema.safeParse(body)
        if (!validation.success) {
            return NextResponse.json({
                success: false,
                message: validation.error.issues[0].message
            }, { status: 400 })
        }
        const updateData = validation.data

        // Check username availibility
        if (updateData.username) {
            const existingUser = await User.findOne({
                username: updateData.username,
                _id: { $ne: userId }
            })

            if (existingUser) {
                return NextResponse.json({
                    success: false,
                    message: "Username is already taken"
                }, { status: 409 })
            }
        }

        // Update authenticated user data
        const updatedUser = await User.findOneAndUpdate(
            { _id: userId, deletedAt: null },
            { $set: updateData },
            {
                new: true,
                runValidators: true
            }
        ).select("name username email bio image accountPrivacy isVerified createdAt")

        if (!updatedUser) {
            return NextResponse.json({
                success: false,
                message: "User not found",
            }, { status: 404 });
        }

        // Return updated profile
        return NextResponse.json(
            {
                success: true,
                message: "Profile updated successfully",
                user: {
                    ...updatedUser.toObject(),
                    ...await getUserRelationshipStatus(updatedUser._id, userId),
                },
            },
            { status: 200 }
        );


    } catch (error) {
        console.log("Update Profile Error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal erver error"
        }, { status: 500 })
    }
}