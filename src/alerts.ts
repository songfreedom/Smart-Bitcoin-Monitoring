import nodemailer from 'nodemailer';
import db from './db.js';

export async function sendTelegramAlert(message: string): Promise<boolean> {
  const settings = db.prepare('SELECT enable_telegram, telegram_bot_token, telegram_chat_id FROM settings WHERE id = 1').get() as any;
  
  if (!settings?.enable_telegram) {
    return false;
  }

  const TELEGRAM_BOT_TOKEN = settings?.telegram_bot_token || process.env.TELEGRAM_BOT_TOKEN;
  const TELEGRAM_CHAT_ID = settings?.telegram_chat_id || process.env.TELEGRAM_CHAT_ID;

  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn('Telegram credentials not set. Skipping alert.');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
      }),
    });

    if (!response.ok) {
      console.error('Failed to send Telegram alert:', await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error('Error sending Telegram alert:', error);
    return false;
  }
}

export async function sendEmailAlert(subject: string, message: string): Promise<boolean> {
  const settings = db.prepare('SELECT enable_email, smtp_host, smtp_port, smtp_user, smtp_pass, email_to FROM settings WHERE id = 1').get() as any;
  
  if (!settings?.enable_email) {
    return false;
  }

  const SMTP_HOST = settings?.smtp_host || process.env.SMTP_HOST || 'smtp.gmail.com';
  const SMTP_PORT = settings?.smtp_port || parseInt(process.env.SMTP_PORT || '587');
  const SMTP_USER = settings?.smtp_user || process.env.SMTP_USER;
  const SMTP_PASS = settings?.smtp_pass || process.env.SMTP_PASS;
  const EMAIL_TO = settings?.email_to || process.env.EMAIL_TO;

  if (!SMTP_USER || !SMTP_PASS || !EMAIL_TO) {
    console.warn('Email credentials not set. Skipping alert.');
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: SMTP_USER,
      to: EMAIL_TO,
      subject,
      text: message,
    });
    return true;
  } catch (error) {
    console.error('Error sending Email alert:', error);
    return false;
  }
}

export async function checkAndAlert(ip: string, status: string, temperature: number, threshold: number = 85) {
  if (status === 'offline') {
    const msg = `⚠️ ALERT: Miner ${ip} is OFFLINE!`;
    await sendTelegramAlert(msg);
    await sendEmailAlert(`Miner Offline: ${ip}`, msg);
  } else if (temperature > threshold) {
    const msg = `🔥 ALERT: Miner ${ip} temperature is too high! (${temperature}°C > ${threshold}°C)`;
    await sendTelegramAlert(msg);
    await sendEmailAlert(`Miner Overheating: ${ip}`, msg);
  }
}
