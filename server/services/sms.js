/**
 * SMS, as a second channel for the same one-time codes email already carries.
 *
 * Twilio over its plain REST API rather than the SDK: one fetch call, no extra
 * dependency in the runtime tree, and nothing to keep in step with a major
 * version bump. The credential is basic auth - Account SID as the user, Auth
 * Token as the password - which is exactly what Twilio's docs describe.
 *
 * Nothing here is assumed to work. `isSmsConfigured()` answers whether the three
 * variables exist, `sendSms` reports what actually happened, and a caller that
 * gets `{ success: false }` falls back to email. A demo or a laptop with no
 * credentials takes the email path and never notices this file exists.
 */
import { isProduction } from '../config/authMode.js';

const ACCOUNT_SID = () => String(process.env.TWILIO_ACCOUNT_SID || '').trim();
const AUTH_TOKEN = () => String(process.env.TWILIO_AUTH_TOKEN || '').trim();
const FROM = () => String(process.env.TWILIO_FROM_NUMBER || '').trim();
const MESSAGING_SERVICE = () => String(process.env.TWILIO_MESSAGING_SERVICE_SID || '').trim();

export const isSmsConfigured = () => Boolean(ACCOUNT_SID() && AUTH_TOKEN() && (FROM() || MESSAGING_SERVICE()));

/**
 * Twilio wants E.164. A bare Indian number is the common input, so a 10-digit
 * number gets the default country code; anything already carrying one is left
 * alone. A number we cannot make sense of is refused rather than guessed at -
 * a wrong guess texts a stranger.
 */
export const normalisePhone = (raw) => {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (!digits) return null;
  if (digits.startsWith('+')) return digits.length >= 8 ? digits : null;
  const cc = String(process.env.SMS_DEFAULT_COUNTRY_CODE || '91').replace(/\D/g, '');
  if (digits.length === 10) return `+${cc}${digits}`;
  if (digits.length > 10) return `+${digits}`;
  return null;
};

/**
 * One message. Returns { success, delivered, sid } or { success:false, reason }.
 *
 * A failure is reported, never swallowed: the caller decides whether email
 * carries the code instead, and the log says which channel was tried.
 */
export async function sendSms(to, body, what = 'sms') {
  if (!isSmsConfigured()) {
    return { success: false, delivered: false, reason: 'sms-unconfigured' };
  }
  const recipient = normalisePhone(to);
  if (!recipient) {
    return {
      success: false,
      delivered: false,
      reason: 'bad-number',
      error: `not a usable number: ${String(to).slice(0, 20)}`,
    };
  }

  const form = new URLSearchParams({ To: recipient, Body: String(body).slice(0, 1500) });
  if (MESSAGING_SERVICE()) form.set('MessagingServiceSid', MESSAGING_SERVICE());
  else form.set('From', FROM());

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID()}/Messages.json`, {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Basic ${Buffer.from(`${ACCOUNT_SID()}:${AUTH_TOKEN()}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = String(payload?.message || `twilio ${res.status}`).slice(0, 200);
      console.error(`[sms] ${what} to ${recipient} failed: ${message}`);
      return { success: false, delivered: false, reason: 'send-failed', error: message };
    }
    return { success: true, delivered: true, sid: payload?.sid, via: 'twilio' };
  } catch (error) {
    const message = String(error?.message || error).slice(0, 200);
    console.error(`[sms] ${what} to ${recipient} failed: ${message}`);
    return { success: false, delivered: false, reason: 'send-failed', error: message };
  }
}

/**
 * Ask Twilio whether the credentials are good, without sending anything.
 *
 * Same job as verifyMailTransport: a wrong SID should be a startup warning, not
 * a sign-in that silently falls back to email for a week.
 */
export async function verifySmsTransport() {
  if (!isSmsConfigured()) return { ok: false, reason: 'sms-unconfigured', error: 'Twilio variables are not all set' };
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${ACCOUNT_SID()}.json`, {
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Basic ${Buffer.from(`${ACCOUNT_SID()}:${AUTH_TOKEN()}`).toString('base64')}`,
      },
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      return {
        ok: false,
        reason: 'verify-failed',
        error: String(payload?.message || `twilio ${res.status}`).slice(0, 200),
      };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: 'verify-failed', error: String(error?.message || error).slice(0, 200) };
  }
}

/** The message body for a sign-in / verification code. */
export const otpMessage = (code, brand) =>
  `${code} is your ${brand || 'Apna Optician'} verification code. Valid for 10 minutes. Do not share it with anyone.`;

export { isProduction };
