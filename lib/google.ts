import { OAuth2Client } from "google-auth-library";

const clientId = process.env.GOOGLE_CLIENT_ID
const clientSecret = process.env.GOOGLE_CLIENT_SECRET
const redirectUri = process.env.GOOGLE_REDIRECT_URI

export const getGoogleOAuthClient = () => {
    if (!clientId || !clientSecret || !redirectUri) {
        throw new Error("Google OAuth environment variables are missing");
    }

    return new OAuth2Client(
        clientId,
        clientSecret,
        redirectUri
    )
}

export const GOOGLE_SCOPES = [
    "openid",
    "email",
    "profile"
]