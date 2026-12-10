'use client';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { updateProfile, changePassword } from '@/app/(auth)/password-actions';

const field = 'w-full bg-obsidian border border-obsidian-border text-paper px-3 py-2.5 mt-1';
const button = 'bg-bone hover:bg-paper text-obsidian font-mono text-xs uppercase tracking-wider font-bold px-5 py-3 disabled:opacity-50';
export default function ProfileForms({ name, email }: { name: string; email: string }) {
  const [message, setMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [pending, start] = useTransition();
  const [changing, startChange] = useTransition();
  return <div className="space-y-6">
    <section className="border border-obsidian-border bg-obsidian-light p-6">
      <h2 className="font-serif text-2xl mb-4">Personal details</h2>
      <form onSubmit={e => { e.preventDefault(); const data = new FormData(e.currentTarget); start(async () => { const r = await updateProfile(data); setMessage(r.error || r.success || ''); }); }} className="space-y-4">
        <label className="block text-sm text-bone-dark">Full name<input className={field} name="fullName" defaultValue={name} autoComplete="name" required maxLength={150} /></label>
        <label className="block text-sm text-bone-dark">Sign-in email<input className={field} value={email} readOnly type="email" /></label>
        <p className="text-xs text-ink-ghost">Your email is used to sign in and recover your account.</p>
        {message && <p role="status" className="text-sm text-paper">{message}</p>}
        <button disabled={pending} className={button}>Save profile</button>
      </form>
    </section>
    <section className="border border-obsidian-border bg-obsidian-light p-6">
      <h2 className="font-serif text-2xl mb-2">Change password</h2>
      <p className="text-sm text-bone-dark mb-4">Signed in with Google and never set a password? <Link href="/forgot-password" className="underline">Set one by email</Link>.</p>
      <form onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const data = new FormData(form); startChange(async () => { const r = await changePassword(data); setPasswordMessage(r.error || r.success || ''); if (r.success) form.reset(); }); }} className="space-y-4">
        <label className="block text-sm text-bone-dark">Current password<input className={field} name="currentPassword" type="password" autoComplete="current-password" required /></label>
        <label className="block text-sm text-bone-dark">New password<input className={field} name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        <label className="block text-sm text-bone-dark">Confirm new password<input className={field} name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
        {passwordMessage && <p role="status" className="text-sm text-paper">{passwordMessage}</p>}
        <button disabled={changing} className={button}>Update password</button>
      </form>
    </section>
  </div>;
}
