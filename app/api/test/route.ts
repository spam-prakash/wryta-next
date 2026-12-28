import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp";

export async function POST(req: NextRequest) {
    try {
        const { otp, email, purpose } = await req.json();

        const result = await verifyOtp(otp, email, purpose);

        return NextResponse.json(result);

    } catch (error) {
        console.error(error);

        return NextResponse.json(
            { success: false, message: "Internal server error" },
            { status: 500 }
        );
    }
}