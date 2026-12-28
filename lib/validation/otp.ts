import z from "zod"

export const verifyOtpSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please provide a valid email address"),

    otp: z
        .string()
        .regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
    
    purpose: z
        .string()
        .min(1, "OTP purpose is required"),
})