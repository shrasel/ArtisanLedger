import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { getDb } from '@/db';
import { users, organizations, type User, type Organization } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { passwordVersion } from '@/lib/password-security';

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  console.warn(
    '[Security Warning] SESSION_SECRET environment variable is not set in production. Set a strong 32+ byte secret immediately.'
  );
}

const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'artisan-ledger-dev-fallback-secret-key-archival-2026'
);
const SESSION_COOKIE_NAME = 'arch_session';
const SESSION_EXPIRY = '7d';
const GOOGLE_OAUTH_STATE_EXPIRY = '10m';

export type GoogleOAuthMode = 'login' | 'signup';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const [user] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new Error('User not found');
  const jwt = await new SignJWT({ userId, passwordVersion: passwordVersion(user.passwordHash) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(SESSION_EXPIRY)
    .sign(SESSION_SECRET);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function createGoogleOAuthState(mode: GoogleOAuthMode) {
  return new SignJWT({ mode, provider: 'google' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(GOOGLE_OAUTH_STATE_EXPIRY)
    .sign(SESSION_SECRET);
}

export async function verifyGoogleOAuthState(state: string): Promise<GoogleOAuthMode | null> {
  try {
    const { payload } = await jwtVerify(state, SESSION_SECRET);
    if (payload.provider !== 'google' || (payload.mode !== 'login' && payload.mode !== 'signup')) {
      return null;
    }
    return payload.mode;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export interface SessionData {
  user: User;
  organization: Organization | null;
}

export async function getSession(): Promise<SessionData | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, SESSION_SECRET);
    const userId = payload.userId as string;
    if (!userId) return null;

    const userList = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
    const user = userList[0];
    if (!user || payload.passwordVersion !== passwordVersion(user.passwordHash)) return null;

    const orgList = await getDb().select().from(organizations).where(eq(organizations.userId, user.id)).limit(1);
    const organization = orgList[0] || null;

    return { user, organization };
  } catch (err) {
    return null;
  }
}

/**
 * Access gate cookie handling for invoice recipient portal
 */
export async function grantInvoiceViewAccess(accessToken: string) {
  const jwt = await new SignJWT({ accessToken, verified: true })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(SESSION_SECRET);

  const cookieStore = await cookies();
  cookieStore.set(`arch_view_${accessToken}`, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours
  });
}

export async function hasInvoiceViewAccess(accessToken: string): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(`arch_view_${accessToken}`)?.value;
    if (!token) return false;

    const { payload } = await jwtVerify(token, SESSION_SECRET);
    return payload.accessToken === accessToken && payload.verified === true;
  } catch {
    return false;
  }
}

