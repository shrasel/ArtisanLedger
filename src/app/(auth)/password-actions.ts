'use server';

import { headers } from 'next/headers';
import { decodeJwt } from 'jose';
import { and, eq } from 'drizzle-orm';
import { Resend } from 'resend';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { createSession, getSession, hashPassword, verifyPassword } from '@/lib/auth';
import { checkResetToken, makeResetToken, validNewPassword } from '@/lib/password-security';
import { checkRateLimit, recordRateLimitFailure } from '@/lib/rateLimit';

const passwordError = 'Use at least 8 characters and no more than 72 UTF-8 bytes.';
const generic = 'If an account exists for that email, we will send a password reset link.';
async function rateKey(scope: string) {
  const h = await headers();
  return `${scope}:${h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'}`;
}
function appUrl() {
  const url = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}` : process.env.APP_URL;
  if (!url) throw new Error('APP_URL is required for password recovery.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') throw new Error('APP_URL must use HTTPS.');
  return parsed.origin;
}
export async function requestPasswordReset(form: FormData) {
  const email = String(form.get('email') || '').trim().toLowerCase();
  const key = await rateKey('reset-request');
  if (!checkRateLimit(key, 5, 15 * 60_000).allowed) return { message: generic };
  recordRateLimitFailure(key);
  if (!email || email.length > 254) return { message: generic };
  try {
    const [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
    if (user) {
      if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error('Recovery email is not configured.');
      const token = await makeResetToken(user.id, user.passwordHash);
      const url = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
      const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: process.env.EMAIL_FROM, to: user.email, subject: 'Reset your Artisan Ledger password',
        text: `Use this link to reset your password: ${url}\n\nThis link expires in 30 minutes and can be used once. If you did not request it, ignore this email.`,
      });
      if (result.error) throw new Error('Recovery email delivery failed.');
    }
  } catch (error) { console.error('Password recovery request failed:', error instanceof Error ? error.message : 'unknown error'); }
  return { message: generic };
}
export async function resetPassword(form: FormData) {
  const token = String(form.get('token') || '');
  const password = String(form.get('password') || '');
  if (!validNewPassword(password)) return { error: passwordError };
  if (password !== String(form.get('confirmPassword') || '')) return { error: 'Passwords do not match.' };
  const key = await rateKey('reset-submit');
  if (!checkRateLimit(key, 10, 15 * 60_000).allowed) return { error: 'Too many attempts. Please try again later.' };
  recordRateLimitFailure(key);
  try {
    if (token.length > 2048) throw new Error('Invalid token');
    const userId = decodeJwt(token).sub;
    if (!userId) throw new Error('Invalid token');
    const [user] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user || !await checkResetToken(token, user.passwordHash, user.id)) throw new Error('Invalid token');
    const hash = await hashPassword(password);
    const updated = await getDb().update(users).set({ passwordHash: hash })
      .where(and(eq(users.id, user.id), eq(users.passwordHash, user.passwordHash))).returning({ id: users.id });
    if (!updated.length) throw new Error('Invalid token');
    return { success: true };
  } catch { return { error: 'This link is invalid or expired. Please request a new one.' }; }
}
export async function updateProfile(form: FormData) {
  const session = await getSession();
  if (!session) return { error: 'Please sign in again.' };
  const name = String(form.get('fullName') || '').trim();
  if (!name || name.length > 150) return { error: 'Enter a name of up to 150 characters.' };
  await getDb().update(users).set({ fullName: name }).where(eq(users.id, session.user.id));
  return { success: 'Profile updated.' };
}
export async function changePassword(form: FormData) {
  const session = await getSession();
  if (!session) return { error: 'Please sign in again.' };
  const key = await rateKey(`change-password:${session.user.id}`);
  if (!checkRateLimit(key, 5, 15 * 60_000).allowed) return { error: 'Too many attempts. Please try again later.' };
  const password = String(form.get('password') || '');
  if (!validNewPassword(password)) return { error: passwordError };
  if (password !== String(form.get('confirmPassword') || '')) return { error: 'Passwords do not match.' };
  if (!await verifyPassword(String(form.get('currentPassword') || ''), session.user.passwordHash)) {
    recordRateLimitFailure(key); return { error: 'Current password is incorrect. Google users can use Forgot password to set one.' };
  }
  const hash = await hashPassword(password);
  const updated = await getDb().update(users).set({ passwordHash: hash })
    .where(and(eq(users.id, session.user.id), eq(users.passwordHash, session.user.passwordHash))).returning({ id: users.id });
  if (!updated.length) return { error: 'Password changed in another session. Please sign in again.' };
  await createSession(session.user.id);
  return { success: 'Password updated. Other sessions have been signed out.' };
}
