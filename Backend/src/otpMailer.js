// Sends 6-digit OTP emails via the user's Google Apps Script Web App URL.
// Set APPS_SCRIPT_OTP_URL (and optional APPS_SCRIPT_SECRET) in Backend/.env / Vercel Env Vars.

export function getAppsScriptUrl() {
  const url = (process.env.APPS_SCRIPT_OTP_URL || '').trim();
  if (!url || url.startsWith('PASTE_YOUR_')) return '';
  return url;
}

export async function sendOtpViaAppsScript({
  to,
  otp,
  purpose = 'signup', // 'signup' | 'forgot'
  name = 'Candidate',
  expiresInMinutes = 10,
}) {
  const url = getAppsScriptUrl();
  if (!url) {
    return {
      sent: false,
      provider: 'unconfigured',
      reason: 'APPS_SCRIPT_OTP_URL is not configured in Backend/.env yet.',
    };
  }

  const secret = (process.env.APPS_SCRIPT_SECRET || '').trim();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'follow', // Crucial: Google Apps Script replies with 302 redirect
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Avoids Apps Script CORS/JSON quirks
      body: JSON.stringify({
        secret,
        to,
        otp,
        purpose,
        name,
        expiresInMinutes,
      }),
      signal: controller.signal,
    });

    const text = await res.text();
    let data = {};
    try {
      data = JSON.parse(text);
    } catch {
      if (!res.ok) {
        return { sent: false, provider: 'apps-script', reason: `Apps Script HTTP ${res.status}` };
      }
      return { sent: true, provider: 'apps-script' };
    }

    if (!res.ok || data.ok === false) {
      return {
        sent: false,
        provider: 'apps-script',
        reason: data.error || `Apps Script HTTP ${res.status}`,
      };
    }

    return {
      sent: true,
      provider: 'apps-script',
      sentTo: data.sentTo || to,
    };
  } catch (err) {
    return {
      sent: false,
      provider: 'apps-script',
      reason: err.name === 'AbortError' ? 'Apps Script request timed out' : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}
