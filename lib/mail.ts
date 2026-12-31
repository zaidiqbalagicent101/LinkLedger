import "server-only";

import nodemailer from "nodemailer";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getSmtpSettings() {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT || "587");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !user || !password) {
    throw new Error("SMTP is not configured.");
  }

  return { host, port, user, password };
}

function mailFrom(user: string) {
  const configured = process.env.MAIL_FROM?.trim();
  if (!configured) return `LinkLedger <${user}>`;

  const senderAddress = configured.match(/<([^<>]+)>/)?.[1]?.trim().toLowerCase()
    ?? configured.toLowerCase();

  return senderAddress === user.toLowerCase()
    ? configured
    : `LinkLedger <${user}>`;
}

function createTransporter() {
  const { host, port, user, password } = getSmtpSettings();

  return {
    user,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
    }),
  };
}

function emailLayout({
  eyebrow,
  title,
  intro,
  content,
  footer = "If you did not request this, you can safely ignore this email.",
}: {
  eyebrow: string;
  title: string;
  intro: string;
  content: string;
  footer?: string;
}) {
  const year = new Date().getUTCFullYear();

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#eef4f1;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;color:#17251f">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#eef4f1;padding:36px 16px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px">
            <tr>
              <td style="padding:0 0 20px;text-align:center">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                  <tr>
                    <td style="width:40px;height:40px;border-radius:12px;background:#0e7a5a;color:#ffffff;text-align:center;font-size:20px;font-weight:bold">L</td>
                    <td style="padding-left:10px;font-size:20px;font-weight:bold;letter-spacing:-0.5px;color:#12211c">LinkLedger</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="overflow:hidden;border:1px solid #dde7e1;border-radius:18px;background:#ffffff">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="height:6px;background:#0e7a5a;font-size:0;line-height:0">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding:38px 36px 34px;text-align:left">
                      <p style="margin:0 0 10px;color:#0e7a5a;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:1.2px">${escapeHtml(eyebrow)}</p>
                      <h1 style="margin:0;font-size:26px;line-height:34px;letter-spacing:-0.7px;color:#17251f">${escapeHtml(title)}</h1>
                      <p style="margin:12px 0 24px;font-size:15px;line-height:24px;color:#718078">${escapeHtml(intro)}</p>
                      ${content}
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px;border-top:1px solid #edf1ee">
                        <tr>
                          <td style="padding-top:20px;font-size:12px;line-height:20px;color:#87928c">${escapeHtml(footer)}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 10px 0;text-align:center;font-size:12px;line-height:20px;color:#87928c">© ${year} LinkLedger<br>Secure account communication</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const { user, transporter } = createTransporter();

  const html = emailLayout({
    eyebrow: "Password recovery",
    title: "Reset your LinkLedger password",
    intro: "We received a request to reset the password for your LinkLedger account.",
    content: `
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 20px">
        <tr>
          <td style="border-radius:10px;background:#0e7a5a">
            <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:14px 22px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold">Reset password</a>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;line-height:20px;color:#718078">This secure link expires in <strong style="color:#34483e">30 minutes</strong>.</p>
    `,
    footer: "If you did not request a password reset, you can ignore this email and your password will remain unchanged.",
  });

  await transporter.sendMail({
    from: mailFrom(user),
    to: email,
    subject: "Reset your LinkLedger password",
    text: `Reset your LinkLedger password\n\nWe received a request to reset your LinkLedger account password.\n\nReset your password: ${resetUrl}\n\nThis link expires in 30 minutes. If you did not request this reset, you can ignore this email.`,
    html,
  });
}

export async function sendVerificationCodeEmail(email: string, code: string) {
  const { user, transporter } = createTransporter();

  const html = emailLayout({
    eyebrow: "Email verification",
    title: "Verify your email address",
    intro: "Enter the verification code below to complete your LinkLedger account setup.",
    content: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 20px;border:1px solid #d7e8df;border-radius:14px;background:#f7faf8">
        <tr>
          <td style="padding:20px 12px;text-align:center;font-size:36px;line-height:44px;font-weight:bold;letter-spacing:12px;color:#0e7a5a">${escapeHtml(code)}</td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;line-height:20px;color:#718078">This code expires in <strong style="color:#34483e">15 minutes</strong>.</p>
    `,
  });

  await transporter.sendMail({
    from: mailFrom(user),
    to: email,
    subject: "Verify your LinkLedger email",
    text: `Verify your LinkLedger email\n\nYour verification code is ${code}.\n\nThis code expires in 15 minutes. If you did not request this code, you can safely ignore this email.`,
    html,
  });
}

export async function sendNotificationEmail(email: string, subject: string, text: string) {
  const { user, transporter } = createTransporter();
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => `<p style="margin:0 0 14px;font-size:14px;line-height:23px;color:#52665b">${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`)
    .join("");

  const html = emailLayout({
    eyebrow: "LinkLedger notification",
    title: subject,
    intro: "You have a new update in your LinkLedger account.",
    content: `<div style="margin-top:6px">${paragraphs}</div>`,
  });

  await transporter.sendMail({
    from: mailFrom(user),
    to: email,
    subject,
    text: `${subject}\n\n${text}\n\nThank you,\nThe LinkLedger team`,
    html,
  });
}
