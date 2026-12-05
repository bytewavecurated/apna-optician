/*
 * The one decision every console login must make after a correct password:
 * allow (and count), or challenge (step-up/2FA). Lives in a service because
 * SEVEN routes were about to copy the same twelve lines - the exact pattern
 * that produced seven different lockout durations in the first place.
 */
import { evaluateLogin } from './mfa.js';
import { createChallenge } from '../routes/mfa.js';

export async function consoleSecondFactor(type, doc) {
  const verdict = await evaluateLogin(type, doc._id, doc);
  if (verdict.kind === 'none') return { allow: true };
  const via = verdict.kind === 'totp' ? 'totp' : verdict.channel === 'phone' ? 'phone' : 'email';
  const challenge = await createChallenge(type, doc, via);
  return { allow: false, challenge };
}
