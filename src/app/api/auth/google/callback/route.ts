import { createRemoteJWKSet, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { organizations, users } from '@/db/schema';
import { createSession, hashPassword, verifyGoogleOAuthState } from '@/lib/auth';
import { eq } from 'drizzle-orm';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

function getAppUrl(request: NextRequest) {
  return (process.env.APP_URL || request.nextUrl.origin).replace(/\/$/, '');
}

function authErrorRedirect(request: NextRequest, mode: 'login' | 'signup', error: string) {
  const appUrl = getAppUrl(request);
  return NextResponse.redirect(
    new URL(`/${mode === 'signup' ? 'register' : 'login'}?error=${encodeURIComponent(error)}`, appUrl)
  );
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const mode = state ? await verifyGoogleOAuthState(state) : null;

  if (!mode) {
    return authErrorRedirect(request, 'login', 'Unable to verify the Google sign-in request. Please try again.');
  }
  if (!code) {
    return authErrorRedirect(request, mode, 'Google sign-in was cancelled or did not complete.');
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return authErrorRedirect(request, mode, 'Google sign-in is not configured yet.');
  }

  try {
    const appUrl = getAppUrl(request);
    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
    });
    const tokenData = (await tokenResponse.json()) as { id_token?: string };
    if (!tokenResponse.ok || !tokenData.id_token) {
      return authErrorRedirect(request, mode, 'Google could not complete sign-in. Please try again.');
    }

    const { payload } = await jwtVerify(tokenData.id_token, GOOGLE_JWKS, {
      audience: clientId,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
    });
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const fullName = typeof payload.name === 'string' ? payload.name.trim() : null;
    if (!email || payload.email_verified !== true) {
      return authErrorRedirect(request, mode, 'Use a Google account with a verified email address.');
    }

    const existing = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
    const user = existing[0] || (
      await getDb()
        .insert(users)
        .values({
          email,
          fullName,
          // Google users never receive this value; it preserves the legacy non-null column safely.
          passwordHash: await hashPassword(crypto.randomUUID()),
        })
        .returning()
    )[0];

    await createSession(user.id);
    const organization = await getDb()
      .select()
      .from(organizations)
      .where(eq(organizations.userId, user.id))
      .limit(1);
    return NextResponse.redirect(new URL(organization[0] ? '/invoices' : '/onboarding', appUrl));
  } catch {
    return authErrorRedirect(request, mode, 'Google sign-in could not be completed. Please try again.');
  }
}
