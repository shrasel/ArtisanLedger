'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { loginAction } from '../actions';
import { ArrowLeft, ArrowRight, Chrome, Loader2 } from 'lucide-react';
import { ArtisanLogo } from '@/components/brand/ArtisanLogo';

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  React.useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get('error');
    if (authError) setError(authError);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await loginAction(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  };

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
        {/* Top Ledger Motif */}
        <div className="text-center pb-6 mb-6 border-b border-bone">
          <ArtisanLogo size="md" className="justify-center mb-3" onPaper />
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-secondary block mb-1">
            WELCOME BACK
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-ink-primary">
            Artisan Ledger
          </h1>
          <p className="text-xs font-sans text-ink-secondary mt-1">
            Sign in to manage your invoices and clients.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 bg-status-vermilion/10 border border-status-vermilion text-status-vermilion text-xs font-mono rounded-[1px]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-secondary block mb-1"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="architect@atelier.com"
              className="w-full bg-paper-dark border border-bone px-3 py-2.5 text-sm font-sans text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary transition-colors"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label
                htmlFor="login-password"
                className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-secondary"
              >
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-ink-secondary underline">Forgot password?</Link>
            </div>
            <input
              id="login-password"
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              className="w-full bg-paper-dark border border-bone px-3 py-2.5 text-sm font-mono text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary transition-colors"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="w-full py-3 bg-ink-primary hover:bg-black disabled:opacity-50 text-paper font-mono text-xs uppercase tracking-[0.2em] font-bold rounded-[1px] flex items-center justify-center gap-2 transition-colors shadow-md"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="my-6 flex items-center gap-3" aria-hidden="true">
          <div className="h-px flex-1 bg-bone" />
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-ghost">or</span>
          <div className="h-px flex-1 bg-bone" />
        </div>

        <a
          href="/api/auth/google?mode=login"
          className="flex w-full items-center justify-center gap-2 rounded-[1px] border border-bone bg-paper-dark px-4 py-3 font-sans text-sm font-semibold text-ink-primary transition-colors hover:bg-bone/60"
        >
          <Chrome className="h-4 w-4" aria-hidden="true" />
          <span>Continue with Google</span>
        </a>

        <div className="mt-8 pt-4 border-t border-bone flex items-center justify-between text-xs font-sans text-ink-secondary">
          <span>New here?</span>
          <Link
            href="/register"
            className="py-1 font-mono text-xs uppercase tracking-wider text-ink-primary hover:underline font-semibold"
          >
            Create an account &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}

