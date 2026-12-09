'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, PencilLine } from 'lucide-react';
import { LineItemEditor, type EditableItem } from '@/components/invoice/LineItemEditor';
import { calculateInvoiceTotals, formatCentsToCurrency, parsePercentToBasisPoints } from '@/lib/utils';

const INITIAL_ITEMS: EditableItem[] = [
  {
    description: 'Schematic site masterplan & spatial study',
    quantity: 1,
    unitPriceCents: 850000,
    totalCents: 850000,
  },
  {
    description: 'Structural CAD modeling',
    quantity: 16,
    unitPriceCents: 15000,
    totalCents: 240000,
  },
];

export function PublicInvoicePlayground() {
  const [items, setItems] = useState<EditableItem[]>(INITIAL_ITEMS);
  const [taxPercent, setTaxPercent] = useState('8.25');
  const taxRateBasisPoints = parsePercentToBasisPoints(taxPercent);
  const totals = useMemo(
    () => calculateInvoiceTotals(items, taxRateBasisPoints),
    [items, taxRateBasisPoints]
  );

  return (
    <section className="mx-auto w-full max-w-4xl px-4 pb-20" aria-labelledby="invoice-playground-title">
      <div className="overflow-hidden rounded-[2px] border border-bone bg-paper text-ink-primary shadow-sheet">
        <div className="flex flex-col gap-3 border-b border-bone bg-paper-dark px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-secondary">
              Try the invoice editor
            </p>
            <h2 id="invoice-playground-title" className="mt-1 font-serif text-xl font-bold text-ink-primary sm:text-2xl">
              Make this invoice your own
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-[1px] border border-status-hunter/30 bg-status-hunter/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-status-hunter sm:self-auto">
            <PencilLine className="h-3 w-3" aria-hidden="true" />
            Nothing is saved
          </span>
        </div>

        <div className="p-5 sm:p-8">
          <div className="mb-7 flex flex-col gap-4 border-b-2 border-ink-primary pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[9px] font-mono uppercase tracking-[0.25em] text-ink-secondary">
                Sample invoice
              </p>
              <h3 className="font-serif text-2xl font-bold text-ink-primary sm:text-3xl">
                Atelier Vance Architecture
              </h3>
              <p className="text-xs font-mono text-ink-secondary">Document no. INV-1084</p>
            </div>
            <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">USD · Net 30</p>
          </div>

          <div className="mb-7 grid gap-4 border-b border-bone pb-6 text-xs sm:grid-cols-2">
            <div>
              <p className="mb-1 text-[9px] font-mono uppercase tracking-wider text-ink-ghost">Issued by</p>
              <p className="font-serif font-bold text-ink-primary">Atelier Vance Architects</p>
              <p className="text-ink-secondary">740 Broadway, 12th Floor, New York</p>
            </div>
            <div>
              <p className="mb-1 text-[9px] font-mono uppercase tracking-wider text-ink-ghost">Billed to</p>
              <p className="font-serif font-bold text-ink-primary">Metro Studio Architecture</p>
              <p className="text-ink-secondary">Attn: Sarah Jenkins, Principal</p>
            </div>
          </div>

          <LineItemEditor items={items} currency="USD" onChange={setItems} />

          <div className="mt-7 flex flex-col gap-6 border-t border-bone pt-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <label htmlFor="playground-tax" className="block text-[10px] font-mono uppercase tracking-wider text-ink-secondary">
                Tax rate
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="playground-tax"
                  inputMode="decimal"
                  value={taxPercent}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (/^\d*\.?\d{0,2}$/.test(value)) setTaxPercent(value);
                  }}
                  className="w-20 rounded-[1px] border border-bone bg-paper-dark px-2 py-1.5 font-mono text-xs text-ink-primary outline-none focus:border-ink-primary"
                />
                <span className="text-xs text-ink-secondary">%</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                Edit a line item or add another one to see the calculation update instantly.
              </p>
            </div>

            <div className="w-full max-w-xs space-y-1 text-right font-mono text-xs sm:w-64">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span>{formatCentsToCurrency(totals.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-ink-secondary">
                <span>Tax</span>
                <span>{formatCentsToCurrency(totals.taxAmountCents)}</span>
              </div>
              <div className="flex justify-between border-t border-ink-primary pt-2 text-sm font-bold text-ink-primary">
                <span>Total</span>
                <span>{formatCentsToCurrency(totals.totalCents)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-bone bg-paper-dark px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-xs text-ink-secondary">Ready to save, send, and track invoices?</p>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-xs font-mono uppercase tracking-wider text-ink-primary hover:underline">
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-[1px] bg-ink-primary px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider text-paper transition-colors hover:bg-black"
            >
              Create an account
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
