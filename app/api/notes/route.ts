import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";

export async function GET() {

    try {

        await connectDB();

        return NextResponse.json({
            success: true,
            message: "Notes fetched successfully"
        });

    } catch (error) {

        return NextResponse.json({
            success: false,
            message: "Something went wrong"
        }, {
            status: 500
        });

    }

}