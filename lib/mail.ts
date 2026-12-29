import "server-only";

import nodemailer from "nodemailer";

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT || "587");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !user || !password) {
    throw new Error("SMTP is not configured.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || `LinkLedger <${user}>`,
    to: email,
    subject: "Reset your LinkLedger password",
    text: `We received a request to reset your LinkLedger password.\n\nReset it using this link:\n${resetUrl}\n\nThis link expires in 30 minutes. If you did not request it, you can ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172a27">
        <h2>Reset your password</h2>
        <p>We received a request to reset your LinkLedger password.</p>
        <p style="margin:28px 0">
          <a href="${resetUrl}" style="display:inline-block;padding:13px 22px;border-radius:8px;background:#0e7a5a;color:#ffffff;text-decoration:none;font-weight:bold">
            Reset password
          </a>
        </p>
        <p>This link expires in 30 minutes.</p>
        <p style="color:#667570;font-size:13px">If you did not request this, you can ignore this email.</p>
      </div>
    `,
  });
}

export async function sendVerificationCodeEmail(email: string, code: string) {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT || "587");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !user || !password) throw new Error("SMTP is not configured.");

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || `LinkLedger <${user}>`,
    to: email,
    subject: "Verify your LinkLedger email",
    text: `Your LinkLedger verification code is ${code}. It expires in 15 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172a27">
        <p>Use this code to verify your LinkLedger account:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:12px;margin:24px 0;color:#0e7a5a">${code}</div>
        <p>This code expires in 15 minutes.</p>
      </div>
    `,
  });
}

export async function sendNotificationEmail(email: string, subject: string, text: string) {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT || "587");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !user || !password) throw new Error("SMTP is not configured.");

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || `LinkLedger <${user}>`,
    to: email,
    subject,
    text,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;color:#172a27"><p>${text.replaceAll("\n", "<br>")}</p><p style="color:#667570;font-size:13px">LinkLedger notification</p></div>`,
  });
}
