'use client';

import React, { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { registerAction } from '../actions';
import { ArrowLeft, ArrowRight, Chrome, Loader2 } from 'lucide-react';
import { ArtisanLogo } from '@/components/brand/ArtisanLogo';

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get('error');
    if (authError) setError(authError);
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const response = await registerAction(formData);
      if (response?.error) setError(response.error);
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
        <div className="text-center pb-6 mb-6 border-b border-bone">
          <ArtisanLogo size="md" className="justify-center mb-3" onPaper />
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-secondary block mb-1">
            GET STARTED
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-ink-primary">
            Artisan Ledger
          </h1>
          <p className="text-xs font-sans text-ink-secondary mt-1">
            Create an account with your email, or continue with Google.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="register-fullname" className="mb-1 block text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary">
              Full name
            </label>
            <input id="register-fullname" type="text" name="fullName" required autoComplete="name" placeholder="Marcus Vance" className="w-full rounded-[1px] border border-bone bg-paper-dark px-3 py-2.5 text-sm text-ink-primary transition-colors focus:border-ink-primary focus:outline-none" />
          </div>
          <div>
            <label htmlFor="register-email" className="mb-1 block text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary">
              Email address
            </label>
            <input id="register-email" type="email" name="email" required autoComplete="email" placeholder="you@company.com" className="w-full rounded-[1px] border border-bone bg-paper-dark px-3 py-2.5 text-sm text-ink-primary transition-colors focus:border-ink-primary focus:outline-none" />
          </div>
          <div>
            <label htmlFor="register-password" className="mb-1 block text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary">
              Password
            </label>
            <input id="register-password" type="password" name="password" required minLength={8} autoComplete="new-password" placeholder="At least 6 characters" className="w-full rounded-[1px] border border-bone bg-paper-dark px-3 py-2.5 font-mono text-sm text-ink-primary transition-colors focus:border-ink-primary focus:outline-none" />
          </div>
          <button type="submit" disabled={isPending} className="flex w-full items-center justify-center gap-2 rounded-[1px] bg-ink-primary px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-paper transition-colors hover:bg-black disabled:opacity-50">
            {isPending ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /><span>Creating account...</span></> : <><span>Create account</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3" aria-hidden="true">
          <div className="h-px flex-1 bg-bone" />
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-ghost">or</span>
          <div className="h-px flex-1 bg-bone" />
        </div>

        <a href="/api/auth/google?mode=signup" className="flex w-full items-center justify-center gap-2 rounded-[1px] border border-bone bg-paper-dark px-4 py-3 font-sans text-sm font-semibold text-ink-primary transition-colors hover:bg-bone/60">
          <Chrome className="h-4 w-4" aria-hidden="true" />
          <span>Continue with Google</span>
        </a>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-ink-secondary">
          By creating an account, you agree to the <Link href="/terms" className="underline underline-offset-2 hover:text-ink-primary">Terms of Service</Link> and acknowledge the <Link href="/privacy" className="underline underline-offset-2 hover:text-ink-primary">Privacy Policy</Link>.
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

