import { createHash, createHmac } from 'crypto';
import { SignJWT, jwtVerify } from 'jose';

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('A strong SESSION_SECRET is required for password recovery.');
  return value;
}

export function passwordVersion(hash: string): string {
  return createHash('sha256').update(hash).digest('hex');
}

export function validNewPassword(password: string): boolean {
  return password.length >= 8 && Buffer.byteLength(password, 'utf8') <= 72;
}

function resetKey(hash: string): Uint8Array {
  return createHmac('sha256', secret()).update('password-reset:').update(hash).digest();
}

export async function makeResetToken(userId: string, hash: string): Promise<string> {
  return new SignJWT({ purpose: 'password-reset' }).setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId).setIssuedAt().setExpirationTime('30m').sign(resetKey(hash));
}

export async function checkResetToken(token: string, hash: string, userId: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, resetKey(hash), { algorithms: ['HS256'] });
    return payload.purpose === 'password-reset' && payload.sub === userId;
  } catch { return false; }
}
