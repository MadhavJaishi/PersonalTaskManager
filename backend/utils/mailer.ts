import nodemailer, { type Transporter } from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

export interface SendOtpEmailParams {
  to: string;
  otp: string;
  username?: string;
  flow: 'signup' | 'signin';
}

let cachedTransporter: Transporter | null = null;

const getTransporter = (): Transporter => {
  if (cachedTransporter) return cachedTransporter;

  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!user || !pass) {
    throw new Error(
      'Email service is not configured. Please set SMTP_USER and SMTP_PASS in backend/.env.'
    );
  }

  const service = process.env.SMTP_SERVICE?.trim();
  if (service) {
    cachedTransporter = nodemailer.createTransport({
      service,
      auth: { user, pass },
    });
    return cachedTransporter;
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  return cachedTransporter;
};

export const sendOtpEmail = async ({
  to,
  otp,
  username,
  flow,
}: SendOtpEmailParams): Promise<void> => {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || '';
  const isSignup = flow === 'signup';
  const greeting = username ? `Hi ${username},` : 'Hello,';
  const actionText = isSignup
    ? 'complete your ClearTrack account registration'
    : 'sign in to your ClearTrack account';

  const info = await transporter.sendMail({
    from: `"ClearTrack" <${from}>`,
    to,
    subject: `${otp} is your ClearTrack verification code`,
    text: `${greeting}\n\nYour ClearTrack verification code is: ${otp}\n\nEnter this code to ${actionText}. This code expires in 10 minutes.\n\nIf you did not request this code, you can safely ignore this email.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #f8fafc; border-radius: 16px;">
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px;">
          <div style="display: inline-block; background: #2563eb; color: #ffffff; font-weight: 700; font-size: 18px; width: 38px; height: 38px; line-height: 38px; text-align: center; border-radius: 10px;">C</div>
          <h2 style="margin: 16px 0 8px; color: #0f172a; font-size: 20px;">ClearTrack Verification</h2>
          <p style="margin: 0 0 20px; color: #475569; font-size: 14px; line-height: 1.5;">
            ${greeting} Use the 6-digit code below to ${actionText}:
          </p>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 20px;">
            <span style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1d4ed8;">${otp}</span>
          </div>
          <p style="margin: 0; color: #64748b; font-size: 12px;">
            This code expires in 10 minutes. If you didn&apos;t request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    `,
  });

  console.log('[mailer] OTP email dispatched:', {
    to,
    from,
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    response: info.response,
  });

  if (info.rejected && info.rejected.length > 0 && (!info.accepted || info.accepted.length === 0)) {
    throw new Error(`Email was rejected by SMTP server: ${info.response}`);
  }
};
