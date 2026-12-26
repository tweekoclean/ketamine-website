import nodemailer from 'nodemailer';

const SITE_DOMAIN = (process.env.SITE_URL || 'https://ketamine.win').replace(/\/+$/, '');

function buildVerificationEmailHtml(code, toEmail) {
  const autoFillUrl = `${SITE_DOMAIN}/register?code=${encodeURIComponent(code)}&email=${encodeURIComponent(toEmail)}`;

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#040308;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;color:#F5F5F7;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#040308;padding:40px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#0A0914;border:1px solid rgba(167,123,255,0.22);border-radius:20px;overflow:hidden;">
            <tr>
              <td style="height:2px;background:linear-gradient(90deg,transparent,#7B3FE4,#C4B5FD,transparent);"></td>
            </tr>
            <tr>
              <td style="padding:36px 32px;text-align:center;">
                <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.24em;color:#A77BFF;text-transform:uppercase;">
                  KETAMINE
                </p>
                <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#FFFFFF;letter-spacing:-0.02em;">
                  Verify your email
                </h1>
                <p style="margin:0 0 26px;font-size:13px;line-height:1.6;color:#9898A6;">
                  Copy the 6-digit code below (double-click to select all) or use the button to auto-fill it on <span style="color:#E5DAFF;">ketamine.win</span>.
                </p>
                <div style="display:inline-block;padding:16px 32px;border-radius:14px;background:#120E24;border:1px solid rgba(139,82,242,0.45);font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,monospace;font-size:30px;font-weight:700;letter-spacing:0.18em;color:#FFFFFF;user-select:all;-webkit-user-select:all;">${code}</div>
                <div style="margin:24px 0 0;">
                  <a href="${autoFillUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 26px;border-radius:12px;background:#7B3FE4;color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;">
                    Copy &amp; Open Verification
                  </a>
                </div>
                <p style="margin:24px 0 0;font-size:12px;color:#7D7D8A;">
                  This code expires in <strong style="color:#D6C2FF;">10 minutes</strong>. If you didn&rsquo;t request it, you can safely ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;font-size:11px;color:#5E5E6A;">
                &copy; ${new Date().getFullYear()} Ketamine &middot; <a href="${SITE_DOMAIN}" style="color:#A77BFF;text-decoration:none;">ketamine.win</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function isMailerConfigured() {
  const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());
  const hasSmtp = Boolean(
    (process.env.SMTP_HOST || '').trim() &&
      (process.env.SMTP_USER || '').trim() &&
      (process.env.SMTP_PASS || '').trim()
  );
  return hasResend || hasSmtp;
}

export async function sendVerificationEmail(toEmail, code) {
  const subject = `${code} is your Ketamine verification code`;
  const text = `Your Ketamine verification code is: ${code}\n\nOpen to auto-fill: ${SITE_DOMAIN}/register?code=${encodeURIComponent(code)}&email=${encodeURIComponent(toEmail)}\n\nThis code expires in 10 minutes.\nIf you did not request this, you can safely ignore this email.`;
  const html = buildVerificationEmailHtml(code, toEmail);

  // 1. Prefer Resend HTTPS API if RESEND_API_KEY is configured (works on all cloud hosts)
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const from = (process.env.EMAIL_FROM || 'Ketamine <noreply@ketamine.win>').trim();
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData?.message || errData?.error || `Email API error (${res.status})`;
      throw new Error(msg);
    }
    return { provider: 'resend' };
  }

  // 2. Fallback to SMTP (Gmail App Password, Brevo, Zoho, Hostinger, etc.)
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  if (host && user && pass) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE === 'true' || process.env.SMTP_SECURE === '1' || port === 465;
    const from = (process.env.EMAIL_FROM || `Ketamine <${user}>`).trim();

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({ from, to: toEmail, subject, text, html });
    return { provider: 'smtp' };
  }

  throw new Error(
    'Email delivery is not configured yet. Add RESEND_API_KEY (or SMTP_HOST, SMTP_USER, SMTP_PASS) in environment variables.'
  );
}
