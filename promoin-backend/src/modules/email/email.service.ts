import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../../lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

const outbox: Array<EmailMessage & { sentAt: Date }> = [];
let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const cfg = env();
  if (!cfg.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: cfg.SMTP_HOST,
      port: cfg.SMTP_PORT,
      secure: cfg.SMTP_SECURE,
      auth: cfg.SMTP_USER ? { user: cfg.SMTP_USER, pass: cfg.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

export const emailService = {
  async send(msg: EmailMessage): Promise<boolean> {
    if (!msg.to) return false;
    const tx = getTransporter();
    if (tx) {
      await tx.sendMail({
        from: env().EMAIL_FROM,
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
      });
      return true;
    }

    outbox.push({ ...msg, sentAt: new Date() });
    if (process.env.NODE_ENV !== "test") {
      console.info(`[email:log] from=${env().EMAIL_FROM} to=${msg.to} subject="${msg.subject}"`);
    }
    return true;
  },

  getOutbox() {
    return outbox;
  },

  clearOutbox() {
    outbox.length = 0;
  },
};
