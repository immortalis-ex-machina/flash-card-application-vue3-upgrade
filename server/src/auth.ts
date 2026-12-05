import { createHash, randomBytes } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});
export const Session = mongoose.model('Session', sessionSchema);
const cookieName = 'flashcard_session';
const sessionDuration = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

function tokenFromRequest(req: Request): string | undefined {
  const cookie = req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  const token = cookie?.slice(cookieName.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function startSession(req: Request, res: Response, userId: mongoose.Types.ObjectId) {
  const previous = tokenFromRequest(req);
  const token = randomBytes(32).toString('hex');
  await Session.create({ tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + sessionDuration) });
  if (previous) await Session.deleteOne({ tokenHash: hashToken(previous) });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionDuration });
}

export async function endSession(req: Request, res: Response) {
  const token = tokenFromRequest(req);
  if (token) await Session.deleteOne({ tokenHash: hashToken(token) });
  res.clearCookie(cookieName, cookieOptions);
}

export async function requireSession(req: Request, res: Response, next: NextFunction) {
  try {
    const token = tokenFromRequest(req);
    const session = token && await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).send('Please log in.');
    res.locals.userId = session.userId.toString();
    return next();
  } catch (error) {
    console.error('Session lookup failed:', error);
    return res.sendStatus(500);
  }
}

// A custom header cannot be sent cross-origin by a browser without CORS permission.
export function requireSameOriginRequest(req: Request, res: Response, next: NextFunction) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-Requested-With') !== 'XMLHttpRequest') {
    return res.sendStatus(403);
  }
  return next();
}
