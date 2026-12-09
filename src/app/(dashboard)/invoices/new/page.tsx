import React from 'react';
import { getDb } from '@/db';
import { clients } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { NewInvoiceClientView } from './NewInvoiceClientView';
import { getOrgBankAccounts } from '@/lib/bankAccounts';

export const dynamic = 'force-dynamic';

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const session = await getSession();
  if (!session || !session.organization) {
    redirect('/login');
  }

  const { clientId } = await searchParams;
  const orgId = session.organization.id;

  // Fetch clients for org
  let clientList = await getDb().select().from(clients).where(eq(clients.orgId, orgId));

  // If no clients exist yet, seed a professional sample client
  if (clientList.length === 0) {
    const [seededClient] = await getDb()
      .insert(clients)
      .values({
        orgId,
        name: 'Sarah Jenkins',
        companyName: 'Metro Studio Architecture',
        email: 'sjenkins@metrostudio.com',
        address: '450 Broadway, Suite 800, New York, NY 10013',
        phone: '+1 (212) 555-0144',
        isDefault: 1,
      })
      .returning();
    clientList = [seededClient];
  }

  // Determine initial selected client: query param > defaultClientId > first isDefault client > first client
  const targetClientId =
    clientId ||
    session.organization.defaultClientId ||
    clientList.find((c) => c.isDefault === 1)?.id ||
    clientList[0]?.id;

  const bankAccountsList = await getOrgBankAccounts(orgId);

  return (
    <NewInvoiceClientView
      organization={session.organization}
      clientsList={clientList}
      bankAccountsList={bankAccountsList}
      initialClientId={targetClientId}
    />
  );
}

