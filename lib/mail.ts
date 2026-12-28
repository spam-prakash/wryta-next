'use server'
import nodemailer, { type Transporter } from "nodemailer";
// import { string } from "zod";

let transporter: Transporter | null = null;

const getTransporter = (): Transporter => {
  if (transporter) return transporter;

  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASSWORD,
  } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
    throw new Error("SMTP environment variables are missing");
  }

  const port = Number(SMTP_PORT);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("Invalid SMTP port");
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASSWORD,
    },
  });

  return transporter;
};

// interface SendEmailOptions {
//   to: string;
//   subject: string;
//   text?: string;
//   html?: string;
// }

export const sendMail = async(
  to: string,
  subject: string,
  text: string,
  html: string,
) => {
  if(!text && ! html){
    throw new Error("Email must contain Text or HTML")
  }

  const {SMTP_FROM} = process.env || ""
  // if (!SMTP_FROM) {
  //   throw new Error("SMTP_USER is missing");
  // }

  try {
    const mailer = getTransporter();

    const info = await mailer.sendMail({
      from: SMTP_FROM,
      to,
      subject,
      text,
      html,
    });

    console.log("Email sent successfully!");

    return info;
  } catch (error) {
    console.error("Email delivery failed:", error);
    throw error;
  }
}

