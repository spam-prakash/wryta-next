import { NextResponse } from "next/server";

import { getSession } from "@/lib/session";
import { getUserStats } from "@/lib/userStats";
import { getUserRelationshipStatus } from "@/lib/userRelationship";

export async function GET() {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json({
                success: false,
                message: "Unautheticated",
                user: null
            }, { status: 401 })
        }

        // Get User
        const user = session.userId;

        if (!user) {
            return NextResponse.json(
                {
                    success: false,
                    message: "User not found",
                    user: null,
                },
                { status: 401 }
            );
        }
        const stats = await getUserStats(session.userId);
        return NextResponse.json(
            {
                success: true,
                message: "User authenticated",
                user: {
                    id: user._id,
                    name: user.name,
                    username: user.username,
                    email: user.email,
                    isVerified: user.isVerified,
                    ...await getUserRelationshipStatus(user._id, user._id),
                },
                stats
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Get User Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Internal server error",
            },
            { status: 500 }
        );
    }
}