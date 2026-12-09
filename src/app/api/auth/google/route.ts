import { NextRequest, NextResponse } from 'next/server';
import { createGoogleOAuthState, type GoogleOAuthMode } from '@/lib/auth';

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

function getAppUrl(request: NextRequest) {
  return (process.env.APP_URL || request.nextUrl.origin).replace(/\/$/, '');
}

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const mode: GoogleOAuthMode = request.nextUrl.searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const appUrl = getAppUrl(request);

  if (!clientId) {
    return NextResponse.redirect(new URL(`/${mode === 'signup' ? 'register' : 'login'}?error=google_not_configured`, appUrl));
  }

  const state = await createGoogleOAuthState(mode);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${appUrl}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  return NextResponse.redirect(`${GOOGLE_AUTHORIZE_URL}?${params.toString()}`);
}
