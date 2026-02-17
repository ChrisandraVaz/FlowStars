import emailjs from '@emailjs/browser';
import { getAppBaseUrl } from './appUrl';

const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;

let emailClientReady = false;

const ensureEmailClient = () => {
  if (emailClientReady) return true;
  if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID) return false;
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
  emailClientReady = true;
  return true;
};

export const saveStar = async (starRecord) => {
  const stars = JSON.parse(localStorage.getItem('flowstars') || '{}');
  const record = { ...starRecord, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  stars[starRecord.slug] = record;
  localStorage.setItem('flowstars', JSON.stringify(stars));
  return record;
};

export const getStarBySlug = async (slug) => {
  const stars = JSON.parse(localStorage.getItem('flowstars') || '{}');
  return stars[slug] || null;
};

export const sendStarEmail = async ({
  slug,
  recipientEmail,
  recipientName,
  senderName,
  transcript,
  shareLink,
}) => {
  if (!ensureEmailClient()) {
    console.warn('EmailJS not configured; skipping email send.');
    return { skipped: true };
  }

  const writtenWithLine = '- Written with Wispr Flow';
  const messageWithSignature = `${transcript}\n\n${writtenWithLine}`;

  const templateParams = {
    to_email: recipientEmail,
    to: recipientEmail,
    email: recipientEmail,
    recipient: recipientEmail,
    reply_to: recipientEmail,
    recipient_email: recipientEmail,
    recipient_name: recipientName,
    sender_name: senderName,
    from_name: senderName,
    message: transcript,
    transcript,
    written_with_flow: writtenWithLine,
    message_with_signature: messageWithSignature,
    slug,
    share_link: shareLink,
    share_url: shareLink,
    link: shareLink,
    url: shareLink,
    app_url: getAppBaseUrl(),
    color_bg: '#0f1115',
    color_card: '#171b24',
    color_text: '#f4ecff',
    color_muted: '#c8b8e6',
    color_accent: '#ff8c6b',
  };

  try {
    const result = await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
    return { ok: true, result };
  } catch (error) {
    console.error('EmailJS send error:', error);
    return { error };
  }
};
