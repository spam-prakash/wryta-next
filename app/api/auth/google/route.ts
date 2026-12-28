import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { CodeChallengeMethod } from "google-auth-library";

import {
    getGoogleOAuthClient,
    GOOGLE_SCOPES,
} from "@/lib/google";

export async function GET() {
    try {
        const oauth2Client = getGoogleOAuthClient();

        // Generate secure OAuth state
        const state = crypto.randomBytes(32).toString("hex");

        // Generate nonce
        const nonce = crypto.randomBytes(32).toString("hex");

        // Generate PKCE values
        const { codeVerifier, codeChallenge } =
            await oauth2Client.generateCodeVerifierAsync();

        // Store OAuth verification values
        const cookieStore = await cookies();

        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax" as const,
            path: "/api/auth/google",
            maxAge: 10 * 60,
        };

        cookieStore.set("google_oauth_state", state, cookieOptions);

        cookieStore.set(
            "google_oauth_nonce",
            nonce,
            cookieOptions
        );

        cookieStore.set(
            "google_code_verifier",
            codeVerifier,
            cookieOptions
        );

        // Generate Google authorization URL
        const authorizationUrl = oauth2Client.generateAuthUrl({
            access_type: "online",
            scope: GOOGLE_SCOPES,
            state,
            nonce,
            code_challenge: codeChallenge,
            code_challenge_method: CodeChallengeMethod.S256,
        });

        // Redirect to Google
        return NextResponse.redirect(authorizationUrl);

    } catch (error) {
        console.error("Google OAuth Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Unable to initiate Google authentication",
            },
            { status: 500 }
        );
    }
}