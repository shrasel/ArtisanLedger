'use client';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { resetPassword } from '../password-actions';
export default function ResetPassword() {
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => { setToken(new URLSearchParams(location.search).get('token') || ''); history.replaceState(null, '', '/reset-password'); }, []);
  return <main id="main-content" className="min-h-screen bg-obsidian flex items-center justify-center p-4"><div className="w-full max-w-md bg-paper text-ink-primary border border-bone shadow-sheet p-8">
    <p className="font-mono text-xs uppercase tracking-widest text-ink-secondary">Artisan Ledger</p><h1 className="font-serif text-3xl mt-2 mb-4">Choose a new password</h1>
    {done ? <p role="status" className="text-sm">Your password has been updated. You can now sign in.</p> : <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); data.set('token', token); start(async () => { const r = await resetPassword(data); setMessage(r.error || ''); if (r.success) setDone(true); }); }} className="space-y-4">
      <label className="block text-sm">New password<input className="block w-full bg-paper-dark border border-bone px-3 py-3 mt-1 text-ink-primary" name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
      <label className="block text-sm">Confirm password<input className="block w-full bg-paper-dark border border-bone px-3 py-3 mt-1 text-ink-primary" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
      {message && <p role="alert" className="text-sm text-status-vermilion">{message}</p>}
      <button disabled={pending || !token} className="w-full bg-ink-primary text-paper font-mono text-xs uppercase tracking-wider font-bold p-3 disabled:opacity-50">Update password</button>
      {!token && <p className="text-sm">Missing reset link. <Link href="/forgot-password" className="underline">Request a new link</Link>.</p>}
    </form>}
    <Link href="/login" className="inline-block mt-6 text-sm underline">Back to sign in</Link>
  </div></main>;
}
