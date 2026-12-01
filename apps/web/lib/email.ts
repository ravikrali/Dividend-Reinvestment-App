import type { AppEnv } from './env';

/** Sends through Resend's HTTP API. Without a key (local dev) the email is printed to the log instead. */
export async function sendEmail(env: AppEnv, msg: { to: string; subject: string; html: string; text: string }) {
  if (!env.RESEND_API_KEY) {
    console.log(`[email] to=${msg.to} subject=${msg.subject}\n${msg.text}`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status} ${await res.text()}`);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function magicLinkEmail(url: string) {
  const text = `Sign in to DivD\n\nOpen this link to sign in. It works once and expires in 10 minutes:\n${url}\n\nIf you didn't ask for this, you can ignore this email.`;
  const html = `<!doctype html><html><body style="margin:0;background:#edf5f2;font-family:Manrope,Segoe UI,Helvetica,Arial,sans-serif;color:#0f1a26">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:24px" cellpadding="0" cellspacing="0"><tr><td style="padding:36px 32px">
<p style="margin:0 0 24px;font-size:20px;font-weight:800">DivD</p>
<h1 style="margin:0 0 12px;font-size:24px;font-weight:800;letter-spacing:-0.02em">Sign in to DivD</h1>
<p style="margin:0 0 28px;font-size:16px;line-height:1.55;color:#566372">This link works once and expires in 10 minutes.</p>
<a href="${esc(url)}" style="display:inline-block;background:#8a2d03;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px">Sign in</a>
<p style="margin:28px 0 0;font-size:13px;line-height:1.5;color:#566372">If you didn't ask for this, you can ignore this email.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: 'Your DivD sign-in link', html, text };
}
