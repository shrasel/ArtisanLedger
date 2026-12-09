'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Chrome } from 'lucide-react';
import { ArtisanLogo } from '@/components/brand/ArtisanLogo';

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get('error');
    if (authError) setError(authError);
  }, []);

  return (
    <main id="main-content" className="min-h-screen bg-obsidian text-paper flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-paper text-ink-primary border border-bone shadow-sheet rounded-[2px] p-6 sm:p-8 md:p-10 relative">
        <Link
          href="/"
          className="absolute left-4 top-4 inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-ink-secondary transition-colors hover:text-ink-primary sm:left-6 sm:top-6"
        >
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          <span>Home</span>
        </Link>
        <div className="text-center pb-6 mb-6 border-b border-bone">
          <ArtisanLogo size="md" className="justify-center mb-3" onPaper />
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-secondary block mb-1">
            GET STARTED
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-ink-primary">
            Artisan Ledger
          </h1>
          <p className="text-xs font-sans text-ink-secondary mt-1">
            Use your Google account to create a secure workspace.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-[1px] border border-status-vermilion bg-status-vermilion/10 p-3 text-xs font-sans text-status-vermilion"
          >
            {error}
          </div>
        )}

        <a
          href="/api/auth/google?mode=signup"
          className="flex w-full items-center justify-center gap-2 rounded-[1px] bg-ink-primary px-4 py-3 font-sans text-sm font-semibold text-paper transition-colors hover:bg-black"
        >
          <Chrome className="h-4 w-4" aria-hidden="true" />
          <span>Continue with Google</span>
        </a>
        <p className="mt-4 text-center text-xs leading-relaxed text-ink-secondary">
          We use your Google identity only to create and secure your account.
        </p>

        <div className="mt-8 pt-4 border-t border-bone flex items-center justify-between text-xs font-sans text-ink-secondary">
          <span>Already registered?</span>
          <Link
            href="/login"
            className="py-1 font-mono text-xs uppercase tracking-wider text-ink-primary hover:underline font-semibold"
          >
            Sign in &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}

