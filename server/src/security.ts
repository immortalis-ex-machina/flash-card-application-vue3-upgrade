import { createHash } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});
export const Attempt = mongoose.model('SecurityAttempt', attemptSchema);
const windowMs = 15 * 60 * 1000;

// Fixed windows are shared across server instances through MongoDB.
export async function allowAttempt(kind: string, account: string, ip: string): Promise<boolean> {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = new Date(windowStart + windowMs);
  const limits = [{ key: `account:${account}`, limit: 10 }, { key: `ip:${ip}`, limit: 100 }];
  const counts = await Promise.all(limits.map(async ({ key, limit }) => {
    const id = createHash('sha256').update(`${kind}:${windowStart}:${key}`).digest('hex');
    let result;
    try {
      result = await Attempt.findOneAndUpdate(
        { _id: id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
        { upsert: true, new: true },
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      result = await Attempt.findOneAndUpdate({ _id: id }, { $inc: { count: 1 } }, { new: true });
    }
    return result.count <= limit;
  }));
  return counts.every(Boolean);
}

export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://commons.wikimedia.org; media-src 'self' https://upload.wikimedia.org; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  }
  next();
}
