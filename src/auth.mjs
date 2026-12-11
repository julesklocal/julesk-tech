import { randomBytes, timingSafeEqual } from 'node:crypto';
import { parseCookies, setCookie } from './http-helpers.mjs';

const SESSION_COOKIE = 'staff_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// In-memory only: a session drops on restart, which just means staff sign
// in again. Fine for a single shared account with no persistence requirement.
const sessions = new Map();

export function constantTimeEquals(a, b) {
  const bufA = Buffer.from(String(a ?? ''));
  const bufB = Buffer.from(String(b ?? ''));
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function createSession() {
  const token = randomBytes32();
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function randomBytes32() {
  return randomBytes(32).toString('base64url');
}

export function destroySession(token) {
  sessions.delete(token);
}

export function isStaffAuthenticated(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return false;
  const session = sessions.get(token);
  if (!session) return false;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}

export function logInStaff(res, secure) {
  const token = createSession();
  setCookie(res, SESSION_COOKIE, token, { httpOnly: true, secure, maxAgeSeconds: SESSION_TTL_MS / 1000 });
}

export function logOutStaff(req, res, secure) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (token) destroySession(token);
  setCookie(res, SESSION_COOKIE, '', { httpOnly: true, secure, maxAgeSeconds: 0 });
}
