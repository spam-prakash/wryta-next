import { randomInt, createHash, timingSafeEqual } from "crypto";
import Otp from "@/models/Otp";
import connectDB from "./db";
import { sendMail } from "./mail";
import { verifyOtpSchema } from "./validation/otp";

const generateOtp = () => {
    return randomInt(100000, 1000000)
}


const hashOtp = (otp: string) => {
    const hashedOtp = createHash("sha256");
    hashedOtp.update(otp)

    return hashedOtp.digest('hex')
}

export const createOtp = async (
    email: string,
    purpose: string
) => {
    const otp = generateOtp().toString();
    const hashedOtp = hashOtp(otp);


    // console.log("Creating OTP for:", email);
    await connectDB();
    const storedOtp = await Otp.findOneAndUpdate(
        { email, purpose }, {
        otpHash: hashedOtp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        lastSentAt: new Date(),
    },
        {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true,
        }
    )
    // console.log("OTP document saved:", storedOtp?._id);

    const isAccountRestore = purpose === "account-restore";
    const subject = isAccountRestore
        ? "Restore your Wryta account"
        : "Verify your Wryta account";
    const text = isAccountRestore
        ? `Your Wryta account restoration code is ${otp}. It expires in 10 minutes.`
        : `Your Wryta OTP is ${otp}. It expires in 5 minutes.`;

    const html = `
        <h2>${isAccountRestore ? "Wryta Account Restoration" : "Wryta Verification"}</h2>
        <p>${isAccountRestore ? "Your account restoration code is:" : "Your OTP is:"}</p>
        <h1>${otp}</h1>
        <p>This OTP expires in 10 minutes.</p>
        <p>If you didn't request this, please ignore this email.</p>
    `;
    await sendMail(email, subject, text, html)
    return storedOtp
}



export const verifyOtp = async (
    otp: string,
    email: string,
    purpose: string
) => {

    // Validate the incoming data
    const validation = verifyOtpSchema.safeParse({ otp, email, purpose })

    if (!validation.success) {
        return {
            success: false,
            message: validation.error.issues[0].message,
        };
    }

    const validatedData = validation.data;


    await connectDB();

    const storedOtp = await Otp.findOne(
        { email: validatedData.email, purpose: validatedData.purpose }
    )
    if (!storedOtp) {
        return { success: false, message: "OTP not found or expired" };
    }

    if (storedOtp.expiresAt.getTime() < Date.now()) {
        await Otp.deleteOne({ email, purpose });
        return { success: false, message: "OTP has expired" };
    }

    if (storedOtp.attempts >= 5) {
        await Otp.deleteOne({ email, purpose });
        return { success: false, message: "Too many attempts. Request a new OTP." };
    }


    const storedOtpHash = storedOtp.otpHash
    const incomingHash = Buffer.from(hashOtp(validatedData.otp), "hex");
    const storedHash = Buffer.from(storedOtpHash, "hex");

    if (incomingHash.length !== storedHash.length) {
        return {
            success: false,
            message: "Invalid OTP"
        };
    }

    const check = timingSafeEqual(incomingHash, storedHash);
    if (!check) {
        await Otp.updateOne(
            { _id: storedOtp._id },
            { $inc: { attempts: 1 } }
        )

        return {
            success: false,
            message: "Invalid OTP"
        }
    }

    await Otp.deleteOne({ email, purpose })
    return {
        success: true,
        message: "OTP verified successfully"
    }

}