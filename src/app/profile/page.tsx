import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { NavHeader } from '@/components/layout/NavHeader';
import ProfileForms from './profile-forms';

export const dynamic = 'force-dynamic';
export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect('/login');
  return <div className="min-h-screen bg-obsidian text-paper">
    {session.organization && <NavHeader companyName={session.organization.companyName} />}
    <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-ink-ghost">Your account</p>
      <h1 className="font-serif text-4xl mt-2 mb-3">Profile & security</h1>
      <p className="text-bone-dark mb-8">Manage your personal information and sign-in credentials.</p>
      <ProfileForms name={session.user.fullName || ''} email={session.user.email} />
    </main>
  </div>;
}
