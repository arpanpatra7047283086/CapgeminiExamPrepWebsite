/**
 * CapPrep AI — Google Apps Script OTP Email Web App
 * ------------------------------------------------------------------
 * HOW TO DEPLOY:
 * 1. Go to https://script.google.com/  →  Click "New project"
 * 2. Delete default code and paste this entire file.
 * 3. (Optional) Change SECRET_TOKEN below and set the same value in
 *    Backend/.env as APPS_SCRIPT_SECRET=... (or leave empty to skip).
 * 4. Click "Deploy" → "New deployment"
 * 5. Select type: "Web app"
 *    - Description: CapPrep AI OTP Mailer
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Click "Deploy" → Authorize Gmail permission → Copy the Web app URL
 *    (looks like: https://script.google.com/macros/s/AKfycb.../exec)
 * 7. Paste that URL into Backend/.env as APPS_SCRIPT_OTP_URL=<URL>
 *    (and in Vercel → Backend → Settings → Environment Variables!)
 */

var SECRET_TOKEN = ''; // Optional: set a secret string & match APPS_SCRIPT_SECRET in Backend/.env
var APP_NAME = 'CapPrep AI';

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: APP_NAME + ' OTP Mailer (Google Apps Script)',
    status: 'active',
  });
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }

    // Optional shared secret check
    if (SECRET_TOKEN && body.secret !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: 'Unauthorized secret token.' });
    }

    var to = String(body.to || '').trim();
    var otp = String(body.otp || '').trim();
    var purpose = String(body.purpose || 'signup').toLowerCase(); // 'signup' | 'forgot'
    var expiresInMinutes = Number(body.expiresInMinutes || 10);
    var userName = String(body.name || 'Candidate').trim();

    if (!to || to.indexOf('@') === -1) {
      return jsonResponse({ ok: false, error: 'Valid recipient email is required.' });
    }
    if (!otp || otp.length < 4) {
      return jsonResponse({ ok: false, error: 'Valid OTP code is required.' });
    }

    var isSignup = purpose === 'signup';
    var subject = isSignup
      ? otp + ' is your ' + APP_NAME + ' Signup Verification Code'
      : otp + ' is your ' + APP_NAME + ' Password Reset Code';

    var heading = isSignup
      ? 'Verify Your Email Address'
      : 'Reset Your Password';

    var intro = isSignup
      ? 'Hi ' + userName + ', welcome to ' + APP_NAME + '! Use the 6-digit verification code below to complete creating your candidate account.'
      : 'Hi ' + userName + ', we received a request to reset your ' + APP_NAME + ' password. Use the 6-digit code below to set a new password.';

    var htmlBody =
      '<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#F5F6F2;padding:24px;border-radius:16px;">' +
        '<div style="background:#0C1410;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">' +
          '<div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#76EFA9;font-weight:bold;">' + APP_NAME + ' • Capgemini Exceller Lab</div>' +
          '<h2 style="margin:6px 0 0;font-size:20px;">' + heading + '</h2>' +
        '</div>' +
        '<div style="background:#ffffff;padding:24px;border-radius:0 0 12px 12px;border:1px solid #E3E7E0;border-top:none;">' +
          '<p style="color:#334155;font-size:14px;line-height:1.6;margin:0 0 20px;">' + intro + '</p>' +
          '<div style="background:#EEF4F0;border:1px solid #C7DDCF;border-radius:12px;padding:18px;text-align:center;margin:0 0 20px;">' +
            '<div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#3B674E;font-weight:bold;margin-bottom:6px;">Your 6-Digit OTP</div>' +
            '<div style="font-family:Courier New,monospace;font-size:34px;font-weight:900;letter-spacing:8px;color:#0C1410;">' + otp + '</div>' +
          '</div>' +
          '<p style="color:#64748B;font-size:12px;line-height:1.5;margin:0;">' +
            'This code expires in <strong>' + expiresInMinutes + ' minutes</strong>. ' +
            'If you did not request this email, you can safely ignore it.' +
          '</p>' +
        '</div>' +
        '<div style="text-align:center;font-size:11px;color:#94A3B8;margin-top:14px;">' +
          APP_NAME + ' — Automated Security Notification' +
        '</div>' +
      '</div>';

    var plainBody =
      heading + '\n\n' +
      intro + '\n\n' +
      'Your OTP Code: ' + otp + '\n' +
      'Expires in: ' + expiresInMinutes + ' minutes.\n\n' +
      'If you did not request this, please ignore this email.';

    GmailApp.sendEmail(to, subject, plainBody, {
      htmlBody: htmlBody,
      name: APP_NAME,
    });

    return jsonResponse({
      ok: true,
      sentTo: to,
      purpose: purpose,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}
