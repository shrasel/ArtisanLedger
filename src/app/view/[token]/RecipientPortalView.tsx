'use client';

import React, { useState } from 'react';
import { PinChallenge } from '@/components/invoice/PinChallenge';
import { InvoicePaperSheet } from '@/components/invoice/InvoicePaperSheet';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { ArtisanLogo } from '@/components/brand/ArtisanLogo';
import type { Invoice, InvoiceItem, Organization, Client, BankAccount } from '@/db/schema';

interface RecipientPortalViewProps {
  token: string;
  invoice: Invoice;
  items: InvoiceItem[];
  organization: Organization;
  client: Client;
  bankAccountsList?: BankAccount[];
  initiallyUnlocked: boolean;
}

export function RecipientPortalView({
  token,
  invoice,
  items,
  organization,
  client,
  bankAccountsList = [],
  initiallyUnlocked,
}: RecipientPortalViewProps) {
  const [unlocked, setUnlocked] = useState(initiallyUnlocked);

  return (
    <div className="min-h-screen bg-obsidian text-paper px-3 sm:px-4 py-6 sm:py-8 md:py-12 flex flex-col items-center">
      {/* Editorial Top Brand Header */}
      <header className="w-full max-w-[850px] flex items-center justify-between gap-2 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-obsidian-border text-xs font-mono">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <ArtisanLogo size="xs" />
          <span className="font-serif font-bold text-sm tracking-wide text-paper uppercase truncate">
            Artisan Ledger
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <ThemeToggle />
          <div className="hidden xs:block sm:block text-ink-ghost tracking-wider uppercase text-[10px]">
            {unlocked ? 'Secure Certified Session' : 'Encrypted Access Gate'}
          </div>
        </div>
      </header>

      <main id="main-content" className="w-full flex flex-col items-center flex-1">
        {!unlocked ? (
          <PinChallenge
            token={token}
            invoiceNumber={invoice.invoiceNumber}
            senderCompanyName={organization.companyName}
            onUnlocked={() => setUnlocked(true)}
          />
        ) : (
          <div className="w-full flex justify-center animate-in fade-in zoom-in-95 duration-500">
            <InvoicePaperSheet
              initialInvoice={invoice}
              initialItems={items}
              organization={organization}
              clientsList={[client]}
              bankAccountsList={bankAccountsList}
              readOnly={true}
              isRecipientView={true}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full max-w-[850px] mt-16 pt-6 border-t border-obsidian-border text-center text-[10px] font-mono text-ink-ghost uppercase tracking-widest">
        Certified Financial Instrument &bull; Artisan Ledger &bull; Archival Legal Record
      </footer>
    </div>
  );
}

