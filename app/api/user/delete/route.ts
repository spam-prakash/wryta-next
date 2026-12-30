// DELETE /api/user/delete: will delete the session user

import { NextResponse } from "next/server";
import User from "@/models/User";
import { deleteSession, getSession, revokeAllSessions } from "@/lib/session";
import connectDB from "@/lib/db";

export async function DELETE() {
    try {
        const session = await getSession()
        if (!session || !session.userId) {
            return NextResponse.json({
                success: false,
                message: "Unauthenticated",
                user: null
            }, { status: 401 })
        }
        const userId = session.userId._id

        await connectDB()

        // Delete User
        const deletedUser = await User.findOneAndUpdate(
            {
                _id: userId,
                deletedAt: null,
            },
            {
                $set: {
                    deletedAt: new Date(),
                    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }
            },
            {
                new: true
            }
        )

        if (!deletedUser) {
            return NextResponse.json(
                {
                    success: false,
                    message: "User not found",
                },
                { status: 404 }
            );
        }

        // Revote all and delete current session
        await revokeAllSessions(userId)
        await deleteSession()

        return NextResponse.json({
            success: true,
            message: "Account deleted",
        }, { status: 200 })
    } catch (error) {
        console.log("Delete Account error: ", error);

        return NextResponse.json({
            success: false,
            message: "Internal sever error",
            user: null
        }, { status: 500 })
    }
}