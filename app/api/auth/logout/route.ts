import { NextRequest, NextResponse } from "next/server";

import connectDB from "@/lib/db";
import { deleteSession } from "@/lib/session";

export async function POST () {
    try{
        // Delete Session
        await deleteSession();

        return NextResponse.json({
            success: true,
            message: "Logged out successfully"
        }, {status: 200} )
    } catch(error){
        console.log("Logout Error: ", error)

        return NextResponse.json({
            success: false,
            message: "Internal Server Error"
        }, {status: 500})
    }
}