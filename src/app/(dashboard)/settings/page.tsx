import React from 'react';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { SettingsForm } from './SettingsForm';
import { getOrgBankAccounts } from '@/lib/bankAccounts';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await getSession();
  if (!session || !session.organization) {
    redirect('/login');
  }

  const bankAccountsList = await getOrgBankAccounts(session.organization.id);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-obsidian-border">
        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-ghost block mb-1">
          SETTINGS
        </span>
        <h1 className="font-serif text-3xl md:text-4xl font-bold tracking-tight text-paper">
          Workspace settings
        </h1>
        <p className="text-xs font-sans text-bone-dark mt-1">
          Set payment details, invoice defaults, branding, and delivery preferences.
        </p>
      </div>

      <SettingsForm
        organization={session.organization}
        initialBankAccounts={bankAccountsList}
      />
    </div>
  );
}

