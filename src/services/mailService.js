const nodemailer = require('nodemailer');
const env = require('../config/env');

/**
 * Custom Nodemailer transport that sends through Brevo's HTTPS API (port 443).
 * Railway's Hobby plan blocks SMTP (25/465/587), so we use HTTPS instead.
 */
const brevoTransport = (apiKey) => ({
  name: 'brevo-https',
  version: '1.0.0',
  send(mail, callback) {
    const { from, to, subject, text, html } = mail.data;

    // "ApiCenar <email@dominio.com>"  ->  { name, email }
    const match = String(from).match(/^(?:"?([^"<]*)"?\s*)?<?([^<>]+)>?$/);
    const sender = {
      name: ((match && match[1]) || 'ApiCenar').trim(),
      email: (match && match[2]).trim(),
    };

    fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [].concat(to).map((email) => ({ email })),
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: AbortSignal.timeout(15000),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(`Brevo responded ${response.status}: ${data.message || JSON.stringify(data)}`);
        }
        callback(null, { messageId: data.messageId, accepted: [].concat(to) });
      })
      .catch((err) => callback(err));
  },
});

/**
 * Custom Nodemailer transport that sends through Resend's HTTPS API (fallback).
 */
const resendTransport = (apiKey) => ({
  name: 'resend-https',
  version: '1.0.0',
  send(mail, callback) {
    const { from, to, subject, text, html } = mail.data;

    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text, html }),
      signal: AbortSignal.timeout(15000),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(`Resend responded ${response.status}: ${data.message || JSON.stringify(data)}`);
        }
        callback(null, { messageId: data.id, accepted: [].concat(to) });
      })
      .catch((err) => callback(err));
  },
});

// Priority: Brevo -> Resend -> console (local development, nothing configured)
const brevoApiKey = process.env.BREVO_API_KEY;
const resendApiKey = env.mail && env.mail.resendApiKey;
const useConsole = !brevoApiKey && !resendApiKey;

let transporter;
if (brevoApiKey) transporter = nodemailer.createTransport(brevoTransport(brevoApiKey));
else if (resendApiKey) transporter = nodemailer.createTransport(resendTransport(resendApiKey));
else transporter = nodemailer.createTransport({ jsonTransport: true });

const sendMail = async ({ to, subject, text, html }) => {
  try {
    const info = await transporter.sendMail({ from: env.mail.from, to, subject, text, html });
    if (useConsole) console.log(`\n[mail:console] To: ${to}\n[mail:console] Subject: ${subject}\n[mail:console] ${text}\n`);
    else console.log(`[mail] Sent "${subject}" to ${to} (id: ${info.messageId})`);
  } catch (err) {
    // Email problems must not break the main flow (registration, forgot-password...)
    console.error(`[mail] Could not send "${subject}" to ${to}:`, err.message);
    console.log(`[mail:not-sent] To: ${to}\n[mail:not-sent] ${text}`);
  }
};

const sendActivationEmail = (user, token) =>
  sendMail({
    to: user.email,
    subject: 'ApiCenar - Confirm your account',
    text: `Hello ${user.firstName || user.userName}, use this activation token with POST /api/auth/confirm-email: ${token}`,
    html: `<p>Hello <b>${user.firstName || user.userName}</b>,</p>
           <p>Use this activation token with <code>POST /api/auth/confirm-email</code>:</p>
           <p><code>${token}</code></p><p>It expires in 24 hours.</p>`,
  });

const sendResetPasswordEmail = (user, token) =>
  sendMail({
    to: user.email,
    subject: 'ApiCenar - Reset your password',
    text: `Hello ${user.firstName || user.userName}, use this token with POST /api/auth/reset-password: ${token}`,
    html: `<p>Hello <b>${user.firstName || user.userName}</b>,</p>
           <p>Use this token with <code>POST /api/auth/reset-password</code>:</p>
           <p><code>${token}</code></p><p>It expires in 1 hour.</p>`,
  });

module.exports = { sendActivationEmail, sendResetPasswordEmail };