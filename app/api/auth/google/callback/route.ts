import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import connectDB from "@/lib/db";
import User from "@/models/User";
import { getGoogleOAuthClient } from "@/lib/google";
import { createSession } from "@/lib/session";

export async function GET(req: NextRequest) {
    const cookieStore = await cookies();

    try {
        const searchParams = req.nextUrl.searchParams;

        const code = searchParams.get("code");
        const state = searchParams.get("state");
        const googleError = searchParams.get("error");

        const storedState = cookieStore.get("google_oauth_state")?.value;
        const nonce = cookieStore.get("google_oauth_nonce")?.value;
        const codeVerifier = cookieStore.get("google_code_verifier")?.value;

        // Handle Google authorization errors
        if (googleError) {
            return NextResponse.redirect(
                new URL("/login?error=google_denied", req.url)
            );
        }

        // Validate OAuth parameters
        if (
            !code ||
            !state ||
            !storedState ||
            state !== storedState ||
            !nonce ||
            !codeVerifier
        ) {
            return NextResponse.redirect(
                new URL("/login?error=invalid_oauth_request", req.url)
            );
        }

        // Exchange authorization code
        const oauth2Client = getGoogleOAuthClient();

        const { tokens } = await oauth2Client.getToken({
            code,
            codeVerifier,
        });

        if (!tokens.id_token) {
            throw new Error("Google ID token not received");
        }

        // Verify Google ID token
        const ticket = await oauth2Client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            !payload.email_verified ||
            payload.nonce !== nonce
        ) {
            throw new Error("Google identity verification failed");
        }

        // Connect database
        await connectDB();

        // Find existing Google account
        let user = await User.findOne({
            googleId: payload.sub,
        });

        if (user?.deletedAt) {
            return NextResponse.redirect(
                new URL("/login?error=account_deleted", req.url)
            );
        }

        if (!user) {
            // Check whether email already exists
            user = await User.findOne({
                email: payload.email.toLowerCase(),
            });

            if (user) {
                if (user.deletedAt) {
                    return NextResponse.redirect(
                        new URL("/login?error=account_deleted", req.url)
                    );
                }

                if (user.googleId && user.googleId !== payload.sub) {
                    return NextResponse.redirect(
                        new URL("/login?error=google_account_already_linked", req.url)
                    );
                }

                user.googleId = payload.sub
                user.isVerified = true
                await user.save()
            } else {
                const email = payload.email.toLowerCase();
                
                // To set the EmailID as base username after signup with google
                const usernameBase = email
                    .slice(0, email.lastIndexOf("@"))
                    .replace(/[^a-z0-9_.]/g, "")
                    .slice(0, 20)
                    .padEnd(3, "_");
                let username = usernameBase;
                let suffix = 0;

                while (await User.exists({ username })) {
                    suffix += 1;
                    const suffixText = `_${suffix}`;
                    username = `${usernameBase.slice(0, 20 - suffixText.length)}${suffixText}`;
                }

                // Create new Google user
                user = await User.create({
                    googleId: payload.sub,
                    email,
                    name: payload.name || "Google User",
                    username,
                    isVerified: true,
                });
            }

        }

        // Establish Wryta session
        await createSession(user._id.toString());

        // Clear OAuth cookies
        cookieStore.delete("google_oauth_state");
        cookieStore.delete("google_oauth_nonce");
        cookieStore.delete("google_code_verifier");

        return NextResponse.redirect(
            new URL("/", req.url)
        );

    } catch (error) {
        console.error("Google Callback Error:", error);

        cookieStore.delete("google_oauth_state");
        cookieStore.delete("google_oauth_nonce");
        cookieStore.delete("google_code_verifier");

        return NextResponse.redirect(
            new URL("/login?error=google_auth_failed", req.url)
        );
    }
}