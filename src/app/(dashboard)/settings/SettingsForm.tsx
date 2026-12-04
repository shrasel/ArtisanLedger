'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Landmark, Settings2, Save, Check, Loader2, FileText, User, Mail, Users } from 'lucide-react';
import type { Organization, Client, BankAccount } from '@/db/schema';
import { BankWalletStack } from '@/components/settings/BankWalletStack';
import { ClientWalletStack } from '@/components/settings/ClientWalletStack';
import {
  parsePercentToBasisPoints,
  formatInvoiceNumber,
  resolveTermsDays,
  addDaysToDateString,
  getRelativeDateString,
  formatEditorialDate,
} from '@/lib/utils';

interface SettingsFormProps {
  organization: Organization;
  clientsList?: Client[];
  initialBankAccounts?: BankAccount[];
}

export function SettingsForm({
  organization,
  clientsList = [],
  initialBankAccounts = [],
}: SettingsFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    entityType: (organization.entityType as 'INDIVIDUAL' | 'FIRM') || 'FIRM',
    companyName: organization.companyName || '',
    principalName: organization.principalName || '',
    letterheadTitle: organization.letterheadTitle || organization.companyName || '',
    letterheadTagline:
      organization.letterheadTagline ?? 'ARCHIVAL FINANCIAL DOCUMENT • CERTIFIED LEDGER',
    taxId: organization.taxId || '',
    email: organization.email || '',
    phone: organization.phone || '',
    addressLine: organization.addressLine || '',
    city: organization.city || '',
    state: organization.state || '',
    postalCode: organization.postalCode || '',
    country: organization.country || 'US',
    defaultCurrency: organization.defaultCurrency || 'USD',
    defaultTerms: organization.defaultTerms || 'NET_30',
    defaultCustomTermsDays: organization.defaultCustomTermsDays ?? 14,
    defaultClientId: organization.defaultClientId || '',
    invoicePrefix: organization.invoicePrefix || 'INV-',
    nextInvoiceNumber: organization.nextInvoiceNumber || 1001,
    defaultTaxPercent: ((organization.defaultTaxRateBasisPoints || 0) / 100).toString(),
    bankName: organization.bankName || '',
    accountHolderName: organization.accountHolderName || '',
    routingNumber: organization.routingNumber || '',
    accountNumber: organization.accountNumber || '',
    swiftBic: organization.swiftBic || '',
    paymentNotes: organization.paymentNotes || '',
    remittanceStubLabel:
      organization.remittanceStubLabel ??
      'TEAR-OFF REMITTANCE ADVICE / WIRE INSTRUCTIONS',
    emailDeliveryProvider:
      (organization.emailDeliveryProvider as 'RESEND' | 'GMAIL_SMTP' | 'CUSTOM_SMTP') ||
      'GMAIL_SMTP',
    smtpHost: organization.smtpHost || '',
    smtpPort: organization.smtpPort || 587,
    smtpSecure: organization.smtpSecure === 1 ? 1 : 0,
    customSmtpUser: organization.customSmtpUser || '',
    customSmtpPass: organization.customSmtpPass || '',
    smtpUser:
      organization.smtpUser ||
      organization.testRecipientEmail ||
      'shahjahan.rasell@gmail.com',
    smtpPass: organization.smtpPass || '',
    resendApiKey: organization.resendApiKey || '',
    emailFrom:
      organization.emailFrom || "Artisan Ledger <onboarding@resend.dev>",
    testRecipientEmail:
      organization.testRecipientEmail || 'shahjahan.rasell@gmail.com',
  });

  const handleChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const payload = {
        ...formData,
        defaultClientId: undefined,
        defaultTaxRateBasisPoints: parsePercentToBasisPoints(formData.defaultTaxPercent),
      };

      const res = await fetch('/api/settings/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error('Failed to update settings');
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error updating settings';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6">
      {/* Notifications */}
      {success && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 bg-status-hunter/10 border border-status-hunter text-status-hunter text-xs font-mono rounded-[1px] flex items-center gap-2"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Organization settings and wire instructions successfully updated.</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 bg-status-vermilion/10 border border-status-vermilion text-status-vermilion text-xs font-mono rounded-[1px]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* TOP ROW LEFT: CLIENTS DIRECTORY */}
        <div
          id="clients"
          className="bg-obsidian-light border border-obsidian-border rounded-[2px] p-5 sm:p-6 space-y-4 h-full"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-obsidian-border text-paper">
            <Users className="w-4 h-4 text-status-brass shrink-0" />
            <div>
              <h2 className="font-serif text-lg font-bold leading-none">
                Clients Directory
              </h2>
              <span className="text-[10px] font-sans text-bone-dark block mt-1">
                Manage client entities, set your default billing recipient, and originate invoices directly.
              </span>
            </div>
          </div>

          <ClientWalletStack
            initialClients={clientsList}
            initialDefaultClientId={organization.defaultClientId}
          />
        </div>

        {/* TOP ROW RIGHT: BANKING & WIRE ACCOUNTS */}
        <div className="bg-obsidian-light border border-obsidian-border rounded-[2px] p-5 sm:p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-obsidian-border text-paper">
              <Landmark className="w-4 h-4 text-status-brass shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-bold leading-none">
                  Banking &amp; Wire Accounts
                </h2>
                <span className="text-[10px] font-sans text-bone-dark block mt-1">
                  Manage multiple bank accounts. The default account is used automatically on new invoices.
                </span>
              </div>
            </div>

            <BankWalletStack
              initialAccounts={initialBankAccounts}
              defaultHolderName={formData.companyName || formData.principalName}
            />

            <div className="pt-3 border-t border-obsidian-border">
              <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                Perforation Stub Header Label (Tear-Off Banner Text)
              </label>
              <input
                type="text"
                placeholder="TEAR-OFF REMITTANCE ADVICE / WIRE INSTRUCTIONS"
                value={formData.remittanceStubLabel}
                onChange={(e) => handleChange('remittanceStubLabel', e.target.value)}
                className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
              />
              <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                Customizes the divider banner text printed across the bottom tear-off section of the invoice and PDF.
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 1: FIRM ENTITY & LEGAL IDENTITY */}
        <div className="bg-obsidian-light border border-obsidian-border rounded-[2px] p-5 sm:p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-obsidian-border text-paper">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-status-brass shrink-0" />
                <div>
                  <h2 className="font-serif text-lg font-bold leading-none">
                    Firm Entity &amp; Legal Identity
                  </h2>
                  <span className="text-[10px] font-sans text-bone-dark block mt-1">
                    Defines the legal Issuer / Creditor record on invoices.
                  </span>
                </div>
              </div>

              {/* Entity Classification Selector */}
              <div
                role="group"
                aria-label="Entity classification"
                className="inline-flex bg-obsidian border border-obsidian-border rounded-[2px] p-0.5 self-start sm:self-auto shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={formData.entityType === 'INDIVIDUAL'}
                  onClick={() => handleChange('entityType', 'INDIVIDUAL')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-[1px] transition-colors ${
                    formData.entityType === 'INDIVIDUAL'
                      ? 'bg-bone text-obsidian font-bold shadow-xs'
                      : 'text-ink-ghost hover:text-paper'
                  }`}
                >
                  <User className="w-3 h-3" aria-hidden="true" />
                  <span>Individual</span>
                </button>
                <button
                  type="button"
                  aria-pressed={formData.entityType === 'FIRM'}
                  onClick={() => handleChange('entityType', 'FIRM')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-[1px] transition-colors ${
                    formData.entityType === 'FIRM'
                      ? 'bg-bone text-obsidian font-bold shadow-xs'
                      : 'text-ink-ghost hover:text-paper'
                  }`}
                >
                  <Building2 className="w-3 h-3" aria-hidden="true" />
                  <span>Firm / LLC</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  {formData.entityType === 'INDIVIDUAL'
                    ? 'Practitioner Full Legal Name *'
                    : 'Principal / Representative'}
                </label>
                <input
                  type="text"
                  required={formData.entityType === 'INDIVIDUAL'}
                  placeholder="e.g. Md Shahjahan Rasel"
                  value={formData.principalName}
                  onChange={(e) => handleChange('principalName', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-sm font-serif font-bold text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  {formData.entityType === 'FIRM'
                    ? 'Registered Firm / Company Name *'
                    : 'Studio / Trade Name (Optional)'}
                </label>
                <input
                  type="text"
                  required={formData.entityType === 'FIRM'}
                  placeholder="e.g. Atelier Vance Architecture LLC"
                  value={formData.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-sm font-serif font-bold text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  {formData.entityType === 'INDIVIDUAL' ? 'Tax ID / SSN / EIN' : 'Corporate Tax ID / EIN'}
                </label>
                <input
                  type="text"
                  value={formData.taxId}
                  onChange={(e) => handleChange('taxId', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Practice Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-sans text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Telephone
                  </label>
                  <input
                    type="text"
                    placeholder="+1 (212) 555-0188"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  Physical Address Line
                </label>
                <input
                  type="text"
                  value={formData.addressLine}
                  onChange={(e) => handleChange('addressLine', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-sans text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-sans text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-sans text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => handleChange('postalCode', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: DOCUMENT LETTERHEAD & MASTHEAD */}
        <div className="bg-obsidian-light border border-obsidian-border rounded-[2px] p-5 sm:p-6 flex flex-col justify-between space-y-5 h-full">
          <div className="space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-obsidian-border text-paper">
              <FileText className="w-4 h-4 text-status-brass shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-bold leading-none">
                  Document Letterhead &amp; Masthead
                </h2>
                <span className="text-[10px] font-sans text-bone-dark block mt-1">
                  Configures the top masthead title and tagline printed across the Living Invoice Sheet and US Letter PDF.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  Letterhead Title (Masthead Heading)
                </label>
                <input
                  type="text"
                  placeholder={
                    formData.companyName ||
                    formData.principalName ||
                    "Artisan Ledger"
                  }
                  value={formData.letterheadTitle}
                  onChange={(e) => handleChange('letterheadTitle', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-sm font-serif font-bold text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
                <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                  Displayed in large serif typography at the top of the document.
                </span>
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  Letterhead Tagline / Subtitle
                </label>
                <input
                  type="text"
                  placeholder="e.g. ARCHIVAL FINANCIAL DOCUMENT • CERTIFIED LEDGER"
                  value={formData.letterheadTagline}
                  onChange={(e) => handleChange('letterheadTagline', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                />
                <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                  Displayed in tracked uppercase small-caps alongside the letterhead title.
                </span>
              </div>
            </div>
          </div>

          {/* Live Cotton Paper Masthead Preview */}
          <div className="p-4 sm:p-5 bg-paper text-ink-primary border border-bone rounded-[2px] shadow-xs mt-auto">
            <div className="text-[9px] font-mono uppercase tracking-widest text-ink-ghost mb-2">
              LIVE LETTERHEAD PREVIEW (ARCHIVAL PAPER)
            </div>
            <div className="border-b-2 border-ink-primary pb-3">
              {formData.letterheadTagline && (
                <span className="text-[9px] font-mono uppercase tracking-[0.25em] text-ink-secondary block mb-0.5">
                  {formData.letterheadTagline}
                </span>
              )}
              <div className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-ink-primary">
                {formData.letterheadTitle ||
                  formData.companyName ||
                  formData.principalName ||
                  "Artisan Ledger"}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: INVOICE DEFAULTS */}
        <div className="bg-obsidian-light border border-obsidian-border rounded-[2px] p-5 sm:p-6 flex flex-col justify-between space-y-4 h-full">
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-obsidian-border text-paper">
              <Settings2 className="w-4 h-4 text-status-brass shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-bold leading-none">
                  Document Standards &amp; Defaults
                </h2>
                <span className="text-[10px] font-sans text-bone-dark block mt-1">
                  Customizable invoice numbering pattern, due-date payment terms, currency, and default tax rate.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Customizable Invoice Number Pattern */}
              <div className="sm:col-span-2 p-3.5 bg-obsidian/40 border border-obsidian-border rounded-[2px] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                      Invoice Number Pattern / Prefix
                    </label>
                    <input
                      type="text"
                      placeholder="INV-{YEAR}-{MONTH}-{DAY}"
                      value={formData.invoicePrefix}
                      onChange={(e) => handleChange('invoicePrefix', e.target.value)}
                      className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                      Next Sequence #
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formData.nextInvoiceNumber}
                      onChange={(e) => handleChange('nextInvoiceNumber', e.target.value)}
                      className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                    />
                  </div>
                </div>

                {/* Quick Variable Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-ink-ghost mr-1">
                    Variables:
                  </span>
                  {['{YEAR}', '{MONTH}', '{DAY}', '{SEQ}'].map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => {
                        const current = formData.invoicePrefix || '';
                        const needsDash =
                          current.length > 0 && !current.endsWith('-') && !current.endsWith('/');
                        handleChange(
                          'invoicePrefix',
                          `${current}${needsDash ? '-' : ''}${token}`
                        );
                      }}
                      className="px-2 py-0.5 text-[10px] font-mono bg-obsidian border border-obsidian-border text-paper hover:border-bone rounded-[1px] transition-colors"
                    >
                      + {token}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleChange('invoicePrefix', 'INV-{YEAR}-{MONTH}-{DAY}')}
                    className="px-2 py-0.5 text-[10px] font-mono bg-status-brass/15 border border-status-brass/50 text-status-brass hover:bg-status-brass/25 rounded-[1px] transition-colors font-semibold"
                  >
                    Preset: INV-&#123;YEAR&#125;-&#123;MONTH&#125;-&#123;DAY&#125;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChange('invoicePrefix', 'INV-')}
                    className="px-2 py-0.5 text-[10px] font-mono bg-obsidian border border-obsidian-border text-ink-ghost hover:text-paper rounded-[1px] transition-colors"
                  >
                    Reset: INV-
                  </button>
                </div>

                {/* Live Resolved Invoice Number Output */}
                <div className="flex items-center justify-between pt-2 border-t border-obsidian-border/80 text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ink-ghost">
                    Next Generated Invoice Number:
                  </span>
                  <span className="font-mono text-xs font-bold text-status-brass bg-obsidian px-2.5 py-1 border border-obsidian-border rounded-[1px]">
                    {formatInvoiceNumber(
                      formData.invoicePrefix,
                      formData.nextInvoiceNumber
                    )}
                  </span>
                </div>
              </div>

              {/* Default Terms & Due Date Calculation */}
              <div className={formData.defaultTerms === 'CUSTOM' ? 'sm:col-span-1' : 'sm:col-span-2'}>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  Default Payment Terms (Calculates Due Date)
                </label>
                <select
                  value={formData.defaultTerms}
                  onChange={(e) => handleChange('defaultTerms', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-sans text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                >
                  <option value="DUE_ON_RECEIPT">Due on Receipt (0 Days)</option>
                  <option value="NET_5">5 Days (Net 5)</option>
                  <option value="NET_10">10 Days (Net 10)</option>
                  <option value="NET_15">15 Days (Net 15)</option>
                  <option value="NET_30">30 Days (Net 30)</option>
                  <option value="NET_60">60 Days (Net 60)</option>
                  <option value="CUSTOM">Custom Days...</option>
                </select>
                <span className="text-[10px] font-mono text-ink-ghost block mt-1">
                  Due Date Preview: Today +{' '}
                  {resolveTermsDays(formData.defaultTerms, formData.defaultCustomTermsDays)} days &rarr;{' '}
                  <strong className="text-paper">
                    {formatEditorialDate(
                      addDaysToDateString(
                        getRelativeDateString(0),
                        resolveTermsDays(formData.defaultTerms, formData.defaultCustomTermsDays)
                      )
                    )}
                  </strong>
                </span>
              </div>

              {formData.defaultTerms === 'CUSTOM' && (
                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Custom Due Date Offset (Days)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={3650}
                      value={formData.defaultCustomTermsDays}
                      onChange={(e) =>
                        handleChange('defaultCustomTermsDays', parseInt(e.target.value, 10) || 0)
                      }
                      className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                    />
                    <span className="text-xs font-mono text-bone-dark shrink-0">Days</span>
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  Ledger Currency
                </label>
                <select
                  value={formData.defaultCurrency}
                  onChange={(e) => handleChange('defaultCurrency', e.target.value)}
                  className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="AUD">AUD ($)</option>
                  <option value="CHF">CHF</option>
                  <option value="BDT">BDT (৳)</option>
                </select>
                <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                  Applies to newly originated invoices only; existing invoices keep their recorded currency.
                </span>
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                  Default Tax Rate (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={formData.defaultTaxPercent}
                    onChange={(e) => handleChange('defaultTaxPercent', e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-xs font-mono text-bone-dark">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 5: EMAIL DISPATCH & DELIVERY ENGINE */}
        <div className="bg-obsidian-light border border-obsidian-border rounded-[2px] p-5 sm:p-6 space-y-5 h-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-obsidian-border text-paper">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-status-brass shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-bold leading-none">
                  Email Dispatch &amp; Delivery Engine
                </h2>
                <span className="text-[10px] font-sans text-bone-dark block mt-1">
                  Choose your delivery provider to send invoices with PDF attachments to primary recipients and CC/BCC.
                </span>
              </div>
            </div>

            {/* Provider Toggle: Gmail SMTP vs Custom SMTP vs Resend API */}
            <div
              role="group"
              aria-label="Email delivery provider"
              className="inline-flex flex-wrap bg-obsidian border border-obsidian-border rounded-[2px] p-0.5 self-start sm:self-auto shrink-0"
            >
              <button
                type="button"
                aria-pressed={formData.emailDeliveryProvider === 'GMAIL_SMTP'}
                onClick={() => handleChange('emailDeliveryProvider', 'GMAIL_SMTP')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-[1px] transition-colors ${
                  formData.emailDeliveryProvider === 'GMAIL_SMTP'
                    ? 'bg-bone text-obsidian font-bold shadow-xs'
                    : 'text-ink-ghost hover:text-paper'
                }`}
              >
                <span>Gmail SMTP</span>
              </button>
              <button
                type="button"
                aria-pressed={formData.emailDeliveryProvider === 'CUSTOM_SMTP'}
                onClick={() => handleChange('emailDeliveryProvider', 'CUSTOM_SMTP')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-[1px] transition-colors ${
                  formData.emailDeliveryProvider === 'CUSTOM_SMTP'
                    ? 'bg-bone text-obsidian font-bold shadow-xs'
                    : 'text-ink-ghost hover:text-paper'
                }`}
              >
                <span>Custom SMTP</span>
              </button>
              <button
                type="button"
                aria-pressed={formData.emailDeliveryProvider === 'RESEND'}
                onClick={() => handleChange('emailDeliveryProvider', 'RESEND')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider rounded-[1px] transition-colors ${
                  formData.emailDeliveryProvider === 'RESEND'
                    ? 'bg-bone text-obsidian font-bold shadow-xs'
                    : 'text-ink-ghost hover:text-paper'
                }`}
              >
                <span>Resend API</span>
              </button>
            </div>
          </div>

          {/* CUSTOM SMTP FORM */}
          {formData.emailDeliveryProvider === 'CUSTOM_SMTP' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-obsidian/40 border border-obsidian-border rounded-[2px] text-xs text-bone-dark leading-relaxed space-y-2">
                <div>
                  <span className="font-bold text-paper block mb-0.5">
                    ✓ Office &amp; Custom Domain SMTP (Full To, CC, BCC):
                  </span>
                  Send directly from your office or custom domain via Microsoft 365, Zoho, cPanel, Fastmail, or any standard SMTP server.
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-mono uppercase text-ink-ghost">Quick Presets:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({
                        ...p,
                        smtpHost: 'smtp.office365.com',
                        smtpPort: 587,
                        smtpSecure: 0,
                      }))
                    }
                    className="px-2 py-0.5 text-[10px] font-mono bg-obsidian border border-obsidian-border text-paper hover:border-bone rounded-[1px]"
                  >
                    Microsoft 365 (587)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({
                        ...p,
                        smtpHost: 'smtp.zoho.com',
                        smtpPort: 465,
                        smtpSecure: 1,
                      }))
                    }
                    className="px-2 py-0.5 text-[10px] font-mono bg-obsidian border border-obsidian-border text-paper hover:border-bone rounded-[1px]"
                  >
                    Zoho Mail (465)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({
                        ...p,
                        smtpHost: 'smtp.mail.me.com',
                        smtpPort: 587,
                        smtpSecure: 0,
                      }))
                    }
                    className="px-2 py-0.5 text-[10px] font-mono bg-obsidian border border-obsidian-border text-paper hover:border-bone rounded-[1px]"
                  >
                    iCloud (587)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="custom-smtp-host"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    SMTP Server Host *
                  </label>
                  <input
                    id="custom-smtp-host"
                    type="text"
                    required
                    placeholder="e.g. smtp.office365.com or mail.yourdomain.com"
                    value={formData.smtpHost}
                    onChange={(e) => handleChange('smtpHost', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-smtp-port"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    SMTP Port *
                  </label>
                  <input
                    id="custom-smtp-port"
                    type="number"
                    min={1}
                    max={65535}
                    value={formData.smtpPort}
                    onChange={(e) => {
                      const portVal = parseInt(e.target.value, 10) || 587;
                      setFormData((p) => ({
                        ...p,
                        smtpPort: portVal,
                        smtpSecure: portVal === 465 ? 1 : 0,
                      }));
                    }}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-smtp-secure"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    Encryption Mode
                  </label>
                  <select
                    id="custom-smtp-secure"
                    value={formData.smtpSecure}
                    onChange={(e) => handleChange('smtpSecure', parseInt(e.target.value, 10))}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  >
                    <option value={0}>STARTTLS (Port 587)</option>
                    <option value={1}>SSL / TLS (Port 465)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="custom-smtp-user"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    SMTP Username / Office Email *
                  </label>
                  <input
                    id="custom-smtp-user"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="you@yourcompany.com"
                    value={formData.customSmtpUser}
                    onChange={(e) => handleChange('customSmtpUser', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-smtp-pass"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    SMTP Password / App Password *
                  </label>
                  <input
                    id="custom-smtp-pass"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Enter mailbox or app password"
                    value={formData.customSmtpPass}
                    onChange={(e) => handleChange('customSmtpPass', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="custom-smtp-test-email"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    Default Quick-Test Recipient
                  </label>
                  <input
                    id="custom-smtp-test-email"
                    type="email"
                    placeholder="you@yourcompany.com"
                    value={formData.testRecipientEmail}
                    onChange={(e) => handleChange('testRecipientEmail', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* GMAIL SMTP FORM */}
          {formData.emailDeliveryProvider === 'GMAIL_SMTP' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-obsidian/40 border border-obsidian-border rounded-[2px] text-xs text-bone-dark leading-relaxed">
                <span className="font-bold text-paper block mb-1">
                  ✓ Universal Delivery (Any To, CC, and BCC recipient):
                </span>
                Sends emails directly through Google&rsquo;s secure SMTP servers from your personal or Google Workspace email. No custom domain verification required!
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="gmail-smtp-user"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    Gmail / Google Account Email *
                  </label>
                  <input
                    id="gmail-smtp-user"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="shahjahan.rasell@gmail.com"
                    value={formData.smtpUser}
                    onChange={(e) => handleChange('smtpUser', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                    Your account email used to authenticate and send invoices.
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="gmail-smtp-pass"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    Google App Password (16 characters) *
                  </label>
                  <input
                    id="gmail-smtp-pass"
                    type="password"
                    autoComplete="new-password"
                    placeholder="xxxx xxxx xxxx xxxx"
                    value={formData.smtpPass}
                    onChange={(e) => handleChange('smtpPass', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                    Generate in 30s at{' '}
                    <a
                      href="https://myaccount.google.com/apppasswords"
                      target="_blank"
                      rel="noreferrer"
                      className="underline text-bone hover:text-paper"
                    >
                      myaccount.google.com/apppasswords
                    </a>
                  </span>
                </div>

                <div className="md:col-span-2 lg:col-span-1">
                  <label
                    htmlFor="gmail-smtp-test-email"
                    className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1"
                  >
                    Default Quick-Test Recipient
                  </label>
                  <input
                    id="gmail-smtp-test-email"
                    type="email"
                    placeholder="shahjahan.rasell@gmail.com"
                    value={formData.testRecipientEmail}
                    onChange={(e) => handleChange('testRecipientEmail', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                    Populates the &ldquo;Use Test Email&rdquo; button in the Dispatch Studio.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* RESEND API FORM */}
          {formData.emailDeliveryProvider === 'RESEND' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-obsidian/40 border border-obsidian-border rounded-[2px] text-xs text-bone-dark leading-relaxed">
                <span className="font-bold text-status-brass block mb-1">
                  Notice on Resend Free Sandbox:
                </span>
                Resend&rsquo;s free sandbox without a custom domain allows sending testing emails only to the account owner&rsquo;s address (<span className="font-mono text-paper">shahjahan.rasell@gmail.com</span>). To deliver to external CC/BCC addresses via Resend, add a domain at <span className="font-mono text-paper">resend.com/domains</span>, or switch to <strong>Gmail SMTP</strong> above.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Default Test Recipient Email
                  </label>
                  <input
                    type="email"
                    placeholder="shahjahan.rasell@gmail.com"
                    value={formData.testRecipientEmail}
                    onChange={(e) => handleChange('testRecipientEmail', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                    Used by the one-click &ldquo;Use Test Email&rdquo; button inside the Dispatch Invoice Studio.
                  </span>
                </div>

                <div>
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Sender From Address
                  </label>
                  <input
                    type="text"
                    placeholder="Artisan Ledger <onboarding@resend.dev>"
                    value={formData.emailFrom}
                    onChange={(e) => handleChange('emailFrom', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                    Keep <span className="font-mono">onboarding@resend.dev</span> to send test emails without a custom domain.
                  </span>
                </div>

                <div className="md:col-span-2 lg:col-span-1">
                  <label className="text-[10px] font-sans uppercase font-bold tracking-wider text-ink-ghost block mb-1">
                    Resend API Key
                  </label>
                  <input
                    type="password"
                    placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    value={formData.resendApiKey}
                    onChange={(e) => handleChange('resendApiKey', e.target.value)}
                    className="w-full bg-obsidian border border-obsidian-border px-3 py-2 text-xs font-mono text-paper rounded-[1px] focus:outline-none focus:border-bone transition-colors"
                  />
                  <span className="text-[10px] font-sans text-ink-ghost block mt-1">
                    Paste a key from{' '}
                    <a
                      href="https://resend.com/api-keys"
                      target="_blank"
                      rel="noreferrer"
                      className="underline text-bone hover:text-paper"
                    >
                      resend.com/api-keys
                    </a>.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-mono uppercase tracking-widest text-obsidian bg-bone hover:bg-paper font-bold rounded-[2px] shadow-md transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Updating Ledger Standards...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Ledger Configurations</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

