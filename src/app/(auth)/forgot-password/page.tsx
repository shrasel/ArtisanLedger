'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { requestPasswordReset } from '../password-actions';
export default function ForgotPassword() {
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();
  return <main id="main-content" className="min-h-screen bg-obsidian flex items-center justify-center p-4"><div className="w-full max-w-md bg-paper text-ink-primary border border-bone shadow-sheet p-8">
    <p className="font-mono text-xs uppercase tracking-widest text-ink-secondary">Artisan Ledger</p><h1 className="font-serif text-3xl mt-2">Reset your password</h1>
    <p className="text-sm text-ink-secondary my-4">Enter your sign-in email and we’ll send a link to reset your password.</p>
    <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); start(async () => { const result = await requestPasswordReset(data); setMessage(result.message); }); }} className="space-y-4">
      <label className="block text-sm">Email address<input className="block w-full bg-paper-dark border border-bone px-3 py-3 mt-1 text-ink-primary" name="email" type="email" autoComplete="email" required /></label>
      {message && <p role="status" className="text-sm">{message}</p>}
      <button disabled={pending} className="w-full bg-ink-primary text-paper font-mono text-xs uppercase tracking-wider font-bold p-3 disabled:opacity-50">Send reset link</button>
    </form><Link href="/login" className="inline-block mt-6 text-sm underline">Back to sign in</Link>
  </div></main>;
}
