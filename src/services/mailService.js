const nodemailer = require('nodemailer');
const env = require('../config/env');

/**
 * Custom Nodemailer transport that sends through Resend's HTTPS API (port 443).
 * Railway's Hobby plan blocks SMTP (25/465/587), so smtp.resend.com would time out.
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

// Without RESEND_API_KEY the emails are printed in the console (local development)
const useConsole = !env.mail.resendApiKey;
const transporter = useConsole
  ? nodemailer.createTransport({ jsonTransport: true })
  : nodemailer.createTransport(resendTransport(env.mail.resendApiKey));

const sendMail = async ({ to, subject, text, html }) => {
  try {
    const info = await transporter.sendMail({ from: env.mail.from, to, subject, text, html });
    if (useConsole) console.log(`\n[mail:console] To: ${to}\n[mail:console] Subject: ${subject}\n[mail:console] ${text}\n`);
    else console.log(`[mail] Sent "${subject}" to ${to} (id: ${info.messageId})`);
  } catch (err) {
    // Email problems must not break the main flow (registration, forgot-password...)
    console.error(`[mail] Could not send "${subject}" to ${to}:`, err.message);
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