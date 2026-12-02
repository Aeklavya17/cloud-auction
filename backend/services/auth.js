const crypto = require('crypto');
require('dotenv').config();

// Teacher authentication.
//
// The auction is played live in a classroom where every student knows the session code,
// so "who is the teacher" cannot be decided by the client. Two secrets do that here:
//
//   1. A teacher PIN, shared verbally with the instructor. Gates the /teacher console and
//      lets a teacher re-claim a session's host token after a page reload.
//   2. A per-session host token, minted at session creation. Authorizes the socket events
//      that drive the auction (start item, sell, unsold, end auction).
//
// Neither is ever shipped in the client bundle.

let cachedPin = null;

function getTeacherPin() {
  if (cachedPin) return cachedPin;

  const fromEnv = (process.env.TEACHER_PIN || '').trim();
  if (fromEnv) {
    cachedPin = fromEnv;
    return cachedPin;
  }

  // No PIN configured. Generate one rather than falling open, and print it so the
  // instructor can still run a class — but make the tradeoff obvious in the log.
  cachedPin = crypto.randomBytes(4).toString('hex').toUpperCase();
  console.warn(
    `\n⚠️  TEACHER_PIN is not set. Generated a temporary PIN: ${cachedPin}\n` +
    `   It changes on every restart. Set TEACHER_PIN in .env for a stable classroom PIN.\n`
  );
  return cachedPin;
}

// Length-independent comparison. timingSafeEqual throws on differing lengths, which would
// itself leak the secret's length, so hash both sides to a fixed width first.
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const hb = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function verifyTeacherPin(pin) {
  if (!pin) return false;
  return safeEqual(pin, getTeacherPin());
}

function newToken() {
  return crypto.randomBytes(24).toString('hex');
}

function hashTeamToken(token) {
  return typeof token === 'string' && /^[a-f0-9]{48}$/.test(token)
    ? crypto.createHash('sha256').update(token).digest('hex')
    : '';
}

function verifyTeamToken(team, token) {
  const hash = hashTeamToken(token);
  return Boolean(hash && team?.joinTokenHash && safeEqual(hash, team.joinTokenHash));
}

// Per-IP throttle on PIN submissions. The generated PIN is only 32 bits, so without this
// it is guessable over the network in minutes.
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000;
const attempts = new Map(); // ip -> { count, firstAt }

function isPinLocked(ip) {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.firstAt > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordPinAttempt(ip) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    attempts.set(ip, { count: 1, firstAt: now });
    return;
  }
  entry.count += 1;
}

function clearPinAttempts(ip) {
  attempts.delete(ip);
}

// Express helper: 429 if locked, 401 on a bad PIN, and clears the counter on success.
// Returns true when the caller should proceed.
function checkPinRequest(req, res) {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';

  if (isPinLocked(ip)) {
    res.status(429).json({ error: 'Too many incorrect attempts. Try again in a few minutes.' });
    return false;
  }

  if (!verifyTeacherPin(req.get('x-teacher-pin') || req.body?.pin)) {
    recordPinAttempt(ip);
    res.status(401).json({ error: 'Incorrect teacher PIN' });
    return false;
  }

  clearPinAttempts(ip);
  return true;
}

function requireTeacher(req, res, next) {
  if (checkPinRequest(req, res)) next();
}

module.exports = {
  getTeacherPin,
  verifyTeacherPin,
  newToken,
  hashTeamToken,
  verifyTeamToken,
  requireTeacher,
  safeEqual,
  isPinLocked,
  recordPinAttempt,
  clearPinAttempts,
  checkPinRequest,
};
