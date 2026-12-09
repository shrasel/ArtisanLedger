import React from 'react';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { clients } from '@/db/schema';
import { getSession } from '@/lib/auth';
import { ClientWalletStack } from '@/components/settings/ClientWalletStack';

export const dynamic = 'force-dynamic';

export default async function ClientsPage() {
  const session = await getSession();
  if (!session || !session.organization) {
    redirect('/login');
  }

  const clientList = await getDb()
    .select()
    .from(clients)
    .where(eq(clients.orgId, session.organization.id))
    .orderBy(desc(clients.createdAt));

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2 border-b border-obsidian-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-paper sm:text-4xl">
            Clients
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-bone-dark">
            Keep billing contacts in one place, choose a default client, and start invoices with the right details.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-ink-ghost">
          {clientList.length} {clientList.length === 1 ? 'client' : 'clients'}
        </span>
      </header>

      <section aria-label="Client directory" className="max-w-4xl">
        <ClientWalletStack
          initialClients={clientList}
          initialDefaultClientId={session.organization.defaultClientId}
        />
      </section>
    </div>
  );
}
