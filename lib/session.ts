import crypto from 'crypto'
import { cookies } from "next/headers";
import connectDB from "./db";
import Session from "@/models/Session";

const COOKIE_NAME = "wryta_session"
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000

// Generate SHA-256 Token
const hashToken = (token: string) => {
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex')
};

// Create a new Session
export const createSession = async (userId: string) => {
    await connectDB()

    const token = crypto.randomBytes(32).toString("hex")

    const tokenHash = hashToken(token)

    const expiresAt = new Date(
        Date.now() + SESSION_DURATION
    );

    await Session.create({
        userId,
        tokenHash,
        expiresAt
    })

    // Set HTTP-only token
    const cookieStore = await cookies()

    cookieStore.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: expiresAt
    })
    return true
}

// Validate esisting Session
export const getSession = async () => {
    await connectDB()

    const cookieStore = await cookies();

    const token = cookieStore.get(COOKIE_NAME)?.value

    if (!token) return null

    const tokenHash = hashToken(token)

    const session = await Session.findOne({
        tokenHash,
        expiresAt: { $gt: new Date() }
    }).populate(
        "userId",
        "name username email isVerified bio image accountPrivacy createdAt deletedAt"
    )

    if (!session || !session.userId || session.userId.deletedAt) return null

    return session
}

export const deleteSession = async () => {
    await connectDB();

    const cookieStore = await cookies();

    const token = cookieStore.get(COOKIE_NAME)?.value

    if (token) {
        await Session.deleteOne({
            tokenHash: hashToken(token)
        })
    }

    cookieStore.delete(COOKIE_NAME)
    return true

}

export const revokeAllSessions = async (userId: string) => {
    await Session.deleteMany({ userId });
};