'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Download,
  Send,
  Save,
  CheckCircle2,
  Copy,
  Plus,
  ExternalLink,
  Building2,
  Calendar,
  AlertCircle,
  FileText,
  Trash2,
} from 'lucide-react';
import { StatusStamp } from './StatusStamp';
import { LineItemEditor, type EditableItem } from './LineItemEditor';
import { DispatchInvoiceModal, type DispatchEmailPayload } from './DispatchInvoiceModal';
import type { Organization, Client, Invoice, BankAccount } from '@/db/schema';
import { resolveInvoiceBankDetails } from '@/lib/bankDetails';
import {
  formatCentsToCurrency,
  formatBasisPointsToPercent,
  parsePercentToBasisPoints,
  parseCurrencyToCents,
  calculateInvoiceTotals,
  getRelativeDateString,
  addDaysToDateString,
  resolveTermsDays,
  formatInvoiceNumber,
  formatEditorialDate,
} from '@/lib/utils';

interface InvoicePaperSheetProps {
  initialInvoice?: Partial<Invoice>;
  initialItems?: EditableItem[];
  organization: Organization;
  clientsList: Client[];
  bankAccountsList?: BankAccount[];
  readOnly?: boolean;
  isRecipientView?: boolean;
}

export function InvoicePaperSheet({
  initialInvoice,
  initialItems,
  organization,
  clientsList,
  bankAccountsList = [],
  readOnly = false,
  isRecipientView = false,
}: InvoicePaperSheetProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const defaultTermsDays = resolveTermsDays(
    organization.defaultTerms,
    organization.defaultCustomTermsDays
  );
  const initialIssueDateStr = initialInvoice?.issueDate || getRelativeDateString(0);

  // Invoice form state
  const [invoiceId, setInvoiceId] = useState<string | undefined>(initialInvoice?.id);
  const [status, setStatus] = useState<string>(initialInvoice?.status || 'DRAFT');
  const [invoiceNumber, setInvoiceNumber] = useState<string>(
    initialInvoice?.invoiceNumber ||
      formatInvoiceNumber(
        organization.invoicePrefix,
        organization.nextInvoiceNumber,
        initialIssueDateStr
      )
  );
  const defaultClientCandidate =
    initialInvoice?.clientId ||
    organization.defaultClientId ||
    clientsList.find((c) => c.isDefault === 1)?.id ||
    (clientsList[0]?.id ?? '');

  const [selectedClientId, setSelectedClientId] = useState<string>(defaultClientCandidate);
  const [issueDate, setIssueDate] = useState<string>(initialIssueDateStr);
  const [dueDate, setDueDate] = useState<string>(
    initialInvoice?.dueDate || addDaysToDateString(initialIssueDateStr, defaultTermsDays)
  );
  const [activeTermsDays, setActiveTermsDays] = useState<number>(defaultTermsDays);

  const handleIssueDateChange = (newIssueDate: string) => {
    setIssueDate(newIssueDate);
    if (newIssueDate && /^\d{4}-\d{2}-\d{2}$/.test(newIssueDate)) {
      // Recalculate Due Date from Issue Date + active payment terms days
      setDueDate(addDaysToDateString(newIssueDate, activeTermsDays));
      // If this is a new draft and the organization prefix uses date variables ({YEAR}, {MONTH}, {DAY}), sync the invoice number
      if (
        !invoiceId &&
        /\{(YEAR|YYYY|YY|MONTH|MM|DAY|DD)\}/i.test(organization.invoicePrefix || '')
      ) {
        setInvoiceNumber(
          formatInvoiceNumber(
            organization.invoicePrefix,
            organization.nextInvoiceNumber,
            newIssueDate
          )
        );
      }
    }
  };
  const [currency, setCurrency] = useState<string>(
    initialInvoice?.currency || organization.defaultCurrency || 'USD'
  );
  const [notes, setNotes] = useState<string>(
    initialInvoice?.notes ?? ''
  );
  const [terms, setTerms] = useState<string>(
    initialInvoice?.termsConditions ?? ''
  );

  // Bank / Remittance selection state
  const defaultBankCandidate =
    initialInvoice?.bankAccountId ||
    bankAccountsList.find((b) => b.isDefault === 1)?.id ||
    bankAccountsList[0]?.id ||
    '';
  const [showBankDetails, setShowBankDetails] = useState<boolean>(
    initialInvoice?.showBankDetails !== 0
  );
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>(
    defaultBankCandidate
  );
  const activeBank = resolveInvoiceBankDetails(
    organization,
    bankAccountsList,
    selectedBankAccountId,
    showBankDetails
  );

  // Line items state
  const [items, setItems] = useState<EditableItem[]>(
    initialItems && initialItems.length > 0
      ? initialItems
      : [
          {
            description: '',
            quantity: 1,
            unitPriceCents: 0,
            totalCents: 0,
          },
        ]
  );

  // Financial rates
  const [taxRateBasisPoints, setTaxRateBasisPoints] = useState<number>(
    initialInvoice?.taxRateBasisPoints ?? (organization.defaultTaxRateBasisPoints || 0)
  );
  const [discountCents, setDiscountCents] = useState<number>(
    initialInvoice?.discountCents || 0
  );
  const [discountFocused, setDiscountFocused] = useState(false);
  const [discountText, setDiscountText] = useState('');

  // Quick Client Drawer modal state
  const [showAddClient, setShowAddClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientCompany, setNewClientCompany] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');
  const [localClients, setLocalClients] = useState<Client[]>(clientsList);

  // Dispatch modal state
  const [showDispatchStudio, setShowDispatchStudio] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);
  const [dispatchInfo, setDispatchInfo] = useState<{
    passcode: string;
    accessToken: string;
    viewUrl: string;
    emailStatus: string;
    recipients?: { to: string[]; cc: string[]; bcc: string[] };
  } | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Calculated Totals
  const totals = calculateInvoiceTotals(items, taxRateBasisPoints, discountCents);

  // Find currently selected client
  const activeClient = localClients.find((c) => c.id === selectedClientId) || localClients[0];

  // Quick Add Client
  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName || !newClientEmail) return;

    try {
      const res = await fetch('/api/clients/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newClientName,
          email: newClientEmail,
          companyName: newClientCompany,
          address: newClientAddress,
        }),
      });
      const data = await res.json();
      if (data.client) {
        setLocalClients((prev) => [data.client, ...prev]);
        setSelectedClientId(data.client.id);
        setShowAddClient(false);
        setNewClientName('');
        setNewClientEmail('');
        setNewClientCompany('');
        setNewClientAddress('');
      }
    } catch (err) {
      console.error('Failed to create client:', err);
    }
  };

  // Save Invoice Draft
  const handleSave = async (customStatus?: string) => {
    setFeedbackMessage(null);
    startTransition(async () => {
      try {
        const payload = {
          id: invoiceId,
          clientId: selectedClientId,
          invoiceNumber,
          status: customStatus || status,
          issueDate,
          dueDate,
          currency,
          subtotalCents: totals.subtotalCents,
          discountCents: totals.discountCents,
          taxRateBasisPoints: totals.taxRateBasisPoints,
          taxAmountCents: totals.taxAmountCents,
          totalCents: totals.totalCents,
          notes,
          termsConditions: terms,
          bankAccountId: showBankDetails ? selectedBankAccountId || null : null,
          showBankDetails,
          items,
        };

        const res = await fetch('/api/invoices/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to save invoice');
        }

        if (customStatus) {
          setStatus(customStatus);
        }

        setFeedbackMessage({ type: 'success', text: 'Invoice record archived successfully.' });

        if (!invoiceId && data.invoice?.id) {
          router.push(`/invoices/${data.invoice.id}`);
        } else {
          router.refresh();
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error saving invoice';
        setFeedbackMessage({ type: 'error', text: message });
      }
    });
  };

  // Persist current invoice state before dispatching (keeping existing status until delivery succeeds)
  const saveCurrentInvoiceForDispatch = async (): Promise<string> => {
    const savePayload = {
      id: invoiceId,
      clientId: selectedClientId,
      invoiceNumber,
      status,
      issueDate,
      dueDate,
      currency,
      subtotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
      taxRateBasisPoints: totals.taxRateBasisPoints,
      taxAmountCents: totals.taxAmountCents,
      totalCents: totals.totalCents,
      notes,
      termsConditions: terms,
      bankAccountId: showBankDetails ? selectedBankAccountId || null : null,
      showBankDetails,
      items,
    };

    const saveRes = await fetch('/api/invoices/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(savePayload),
    });

    const saveData = await saveRes.json();
    if (!saveRes.ok) {
      throw new Error(saveData.error || 'Failed to save invoice before dispatch');
    }

    const activeId = invoiceId || saveData.invoice?.id;
    if (!activeId) {
      throw new Error('Could not resolve invoice ID');
    }
    if (!invoiceId) {
      setInvoiceId(activeId);
    }
    return activeId;
  };

  // Confirm & Dispatch Invoice from Pre-Dispatch Studio Modal
  const handleConfirmDispatch = async (emailPayload: DispatchEmailPayload) => {
    setFeedbackMessage(null);
    setDispatchError(null);
    startTransition(async () => {
      try {
        const hadExistingId = Boolean(invoiceId);
        const activeId = await saveCurrentInvoiceForDispatch();

        // Trigger dispatch with customized recipients, subject, and message
        const dispatchRes = await fetch(`/api/invoices/${activeId}/dispatch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(emailPayload),
        });
        const dispatchData = await dispatchRes.json();

        if (!dispatchRes.ok || !dispatchData.success) {
          setDispatchError(
            dispatchData.error ||
              'Email delivery failed. Your invoice status was unchanged and no PIN was generated.'
          );
          return;
        }

        const providerLabel =
          dispatchData.provider === 'CUSTOM_SMTP'
            ? 'Custom SMTP'
            : dispatchData.provider === 'GMAIL_SMTP'
            ? 'Gmail SMTP'
            : 'Resend';

        setShowDispatchStudio(false);
        setDispatchError(null);
        setStatus('SENT');
        setDispatchInfo({
          passcode: dispatchData.passcode,
          accessToken: dispatchData.accessToken,
          viewUrl: dispatchData.viewUrl,
          recipients: dispatchData.recipients || {
            to: emailPayload.to,
            cc: emailPayload.cc,
            bcc: emailPayload.bcc,
          },
          emailStatus: dispatchData.simulated
            ? 'Simulated Dispatch (No live email provider configured in Settings — share the Portal Link & PIN below)'
            : `Live Email Dispatched via ${providerLabel} with tokenized link & PIN`,
        });

        if (!hadExistingId && activeId) {
          router.push(`/invoices/${activeId}`);
        } else {
          router.refresh();
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error dispatching invoice';
        setDispatchError(message);
      }
    });
  };

  // Generate Portal Link & 6-Digit PIN manually without sending any email
  const handleGeneratePortalOnly = async () => {
    setFeedbackMessage(null);
    setDispatchError(null);
    startTransition(async () => {
      try {
        const hadExistingId = Boolean(invoiceId);
        const activeId = await saveCurrentInvoiceForDispatch();

        const dispatchRes = await fetch(`/api/invoices/${activeId}/dispatch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ portalOnly: true }),
        });
        const dispatchData = await dispatchRes.json();

        if (!dispatchRes.ok || !dispatchData.success) {
          setDispatchError(dispatchData.error || 'Failed to generate portal link & PIN');
          return;
        }

        setShowDispatchStudio(false);
        setDispatchError(null);
        setStatus('SENT');
        setDispatchInfo({
          passcode: dispatchData.passcode,
          accessToken: dispatchData.accessToken,
          viewUrl: dispatchData.viewUrl,
          emailStatus: 'Portal Link & 6-Digit PIN Generated (No Email Sent — Share Manually)',
        });

        if (!hadExistingId && activeId) {
          router.push(`/invoices/${activeId}`);
        } else {
          router.refresh();
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error generating portal link & PIN';
        setDispatchError(message);
      }
    });
  };

  // Mark Paid
  const handleMarkPaid = async () => {
    if (!invoiceId) {
      await handleSave('PAID');
    } else {
      startTransition(async () => {
        try {
          const res = await fetch(`/api/invoices/${invoiceId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'PAID' }),
          });
          if (res.ok) {
            setStatus('PAID');
            setFeedbackMessage({ type: 'success', text: 'Invoice certified as PAID.' });
            router.refresh();
          }
        } catch (err) {
          console.error(err);
        }
      });
    }
  };

  // Delete Invoice
  const handleDeleteInvoice = async () => {
    if (!invoiceId) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/invoices/${invoiceId}/delete`, {
          method: 'POST',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to delete invoice');
        }
        router.push('/invoices');
        router.refresh();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error deleting invoice';
        setFeedbackMessage({ type: 'error', text: message });
        setShowDeleteConfirm(false);
      }
    });
  };

  const pdfDownloadUrl = invoiceId
    ? `/api/invoices/${invoiceId}/pdf${initialInvoice?.accessToken ? `?token=${initialInvoice.accessToken}` : ''}`
    : null;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Top Floating Operational Bar (Seller View) */}
      {!readOnly && (
        <div className="w-full max-w-[850px] 2xl:max-w-[960px] mb-5 sm:mb-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4 px-0.5 sm:px-2">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] sm:text-xs font-mono uppercase tracking-widest text-ink-ghost">
                STATUS:
              </span>
              <StatusStamp status={status} size="sm" />
            </div>

            {/* Compact secondary actions on Mobile */}
            <div className="flex sm:hidden items-center gap-1.5">
              {invoiceId && pdfDownloadUrl && (
                <a
                  href={pdfDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-bone-dark hover:text-paper bg-obsidian-light border border-obsidian-border rounded-[2px]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </a>
              )}
              {status !== 'PAID' && (
                <button
                  type="button"
                  onClick={handleMarkPaid}
                  disabled={isPending}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-status-hunter border border-status-hunter/40 rounded-[2px]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Paid</span>
                </button>
              )}
              {invoiceId && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isPending}
                  title="Delete Invoice"
                  aria-label="Delete Invoice"
                  className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center p-1.5 text-status-vermilion border border-status-vermilion/40 rounded-[2px]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            {invoiceId && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isPending}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider text-status-vermilion hover:bg-status-vermilion/10 border border-status-vermilion/40 rounded-[2px] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}

            {invoiceId && pdfDownloadUrl && (
              <a
                href={pdfDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider text-bone-dark hover:text-paper bg-obsidian-light hover:bg-obsidian-border border border-obsidian-border rounded-[2px] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF Document</span>
              </a>
            )}

            {status !== 'PAID' && (
              <button
                type="button"
                onClick={handleMarkPaid}
                disabled={isPending}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider text-status-hunter hover:bg-status-hunter/10 border border-status-hunter/40 rounded-[2px] transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark as Paid</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isPending}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 sm:py-1.5 text-xs font-mono uppercase tracking-wider text-paper bg-obsidian-light hover:bg-obsidian-border border border-obsidian-border rounded-[2px] transition-colors shadow-sm"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>{isPending ? 'Saving...' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDispatchError(null);
                setShowDispatchStudio(true);
              }}
              disabled={isPending}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 sm:py-1.5 text-xs font-mono uppercase tracking-wider text-obsidian bg-bone hover:bg-paper font-semibold rounded-[2px] transition-colors shadow-md"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>{isPending ? 'Dispatching...' : 'Dispatch Invoice'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Recipient Action Bar */}
      {isRecipientView && (
        <div className="w-full max-w-[850px] 2xl:max-w-[960px] mb-5 sm:mb-6 flex flex-wrap items-center justify-between gap-3 px-1 sm:px-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono uppercase tracking-widest text-ink-ghost">
              VERIFIED PORTAL:
            </span>
            <StatusStamp status={status} size="sm" />
          </div>
          {pdfDownloadUrl && (
            <a
              href={pdfDownloadUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono uppercase tracking-widest text-paper bg-obsidian hover:bg-obsidian-light border border-obsidian-border rounded-[2px] shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Official PDF</span>
            </a>
          )}
        </div>
      )}

      {/* Feedback Alert */}
      {feedbackMessage && (
        <div
          role={feedbackMessage.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`w-full max-w-[850px] 2xl:max-w-[960px] mb-4 p-3 rounded-[2px] text-xs font-mono flex items-center justify-between border ${
            feedbackMessage.type === 'success'
              ? 'bg-[#2B4C3F]/10 border-status-hunter text-status-hunter'
              : 'bg-[#C84630]/10 border-status-vermilion text-status-vermilion'
          }`}
        >
          <span>{feedbackMessage.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="px-2 py-1 text-xs underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* THE ARCHIVAL COTTON PAPER CANVAS */}
      <div
        className="w-full max-w-[850px] 2xl:max-w-[960px] bg-paper text-ink-primary shadow-sheet border border-bone rounded-[2px] p-4 sm:p-8 md:p-14 2xl:p-16 relative overflow-hidden transition-shadow duration-300"
        style={{
          backgroundImage:
            'radial-gradient(#18191B 0.35px, transparent 0.35px), radial-gradient(#18191B 0.35px, #FAF8F5 0.35px)',
          backgroundSize: '24px 24px',
          backgroundPosition: '0 0, 12px 12px',
        }}
      >
        {/* Subtle Archival Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none opacity-[0.025] rotate-[-25deg] text-center">
          <span className="font-serif text-8xl font-black uppercase tracking-widest text-ink-primary">
            ARCHIVAL
          </span>
        </div>

        {/* Paper Sheet Header (Document Letterhead — No underline, no status stamp on sheet) */}
        <div className="relative mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="min-w-0">
            {(organization.letterheadTagline ?? 'ARCHIVAL FINANCIAL DOCUMENT • CERTIFIED LEDGER') && (
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-ink-secondary block mb-1 [overflow-wrap:anywhere]">
                {organization.letterheadTagline ?? 'ARCHIVAL FINANCIAL DOCUMENT • CERTIFIED LEDGER'}
              </span>
            )}
            <h1
              dir="auto"
              className="font-serif text-3xl md:text-4xl font-bold tracking-tight text-ink-primary break-words"
            >
              {organization.letterheadTitle ||
                organization.companyName ||
                organization.principalName ||
                'Artisan Ledger'}
            </h1>
            <p className="text-xs font-sans text-ink-secondary mt-1 tracking-wide [overflow-wrap:anywhere]">
              Document No. <span className="font-mono font-semibold">{invoiceNumber || '—'}</span>
            </p>
          </div>
        </div>

        {/* Structured Grid Metadata: From & Billed to */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-8 mb-8 border-b border-bone">
          {/* Sender / From Info */}
          <div className="min-w-0">
            <h2 className="text-[10px] font-sans font-bold uppercase tracking-[0.15em] text-ink-secondary mb-3 flex items-center gap-1.5">
              <Building2 className="w-3 h-3 text-ink-ghost shrink-0" />
              <span>From</span>
            </h2>
            <div className="space-y-1 text-sm font-sans text-ink-secondary">
              {organization.entityType === 'INDIVIDUAL' ? (
                <>
                  <div dir="auto" className="font-serif font-bold text-base text-ink-primary break-words">
                    {organization.principalName || organization.companyName}
                  </div>
                  {organization.companyName &&
                    organization.principalName &&
                    organization.companyName !== organization.principalName && (
                      <div dir="auto" className="text-xs font-medium text-ink-primary break-words">
                        {organization.companyName}
                      </div>
                    )}
                </>
              ) : (
                <>
                  <div dir="auto" className="font-serif font-bold text-base text-ink-primary break-words">
                    {organization.companyName || organization.principalName}
                  </div>
                  {organization.principalName &&
                    organization.principalName !== organization.companyName && (
                      <div dir="auto" className="text-xs text-ink-secondary break-words">
                        Principal: {organization.principalName}
                      </div>
                    )}
                </>
              )}
              {organization.addressLine && (
                <div dir="auto" className="break-words">
                  {organization.addressLine}
                </div>
              )}
              {[organization.city, organization.state, organization.postalCode].some(Boolean) && (
                <div className="break-words">
                  {[organization.city, organization.state, organization.postalCode].filter(Boolean).join(', ')}
                </div>
              )}
              {organization.country && <div>Country: {organization.country}</div>}
              {organization.taxId && (
                <div className="font-mono text-xs pt-1 text-ink-primary [overflow-wrap:anywhere]">
                  Tax ID: {organization.taxId}
                </div>
              )}
              {organization.email && (
                <div className="text-xs text-ink-secondary [overflow-wrap:anywhere]">
                  {organization.email}
                </div>
              )}
              {organization.phone && (
                <div className="text-xs font-mono text-ink-secondary [overflow-wrap:anywhere]">
                  {organization.phone}
                </div>
              )}
            </div>
          </div>

          {/* Client / Billed to Info */}
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[10px] font-sans font-bold uppercase tracking-[0.15em] text-ink-secondary flex items-center gap-1.5">
                <FileText className="w-3 h-3 text-ink-ghost shrink-0" />
                <span>Billed to</span>
              </h2>

              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setShowAddClient(true)}
                  className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary hover:text-ink-primary flex items-center gap-1 hover:underline shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Client</span>
                </button>
              )}
            </div>

            {readOnly ? (
              <div className="space-y-1 text-sm font-sans text-ink-secondary">
                <div dir="auto" className="font-serif font-bold text-base text-ink-primary break-words">
                  {activeClient?.companyName || activeClient?.name || '—'}
                </div>
                {activeClient?.companyName && (
                  <div dir="auto" className="break-words">
                    Attn: {activeClient?.name}
                  </div>
                )}
                {activeClient?.address && (
                  <div dir="auto" className="break-words">
                    {activeClient.address}
                  </div>
                )}
                {activeClient?.email && (
                  <div className="text-xs [overflow-wrap:anywhere]">{activeClient.email}</div>
                )}
                {activeClient?.phone && (
                  <div className="text-xs font-mono [overflow-wrap:anywhere]">{activeClient.phone}</div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <select
                    aria-label="Select billed client"
                    value={selectedClientId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedClientId(nextId);
                      if (!invoiceId) {
                        const matched = localClients.find((c) => c.id === nextId);
                        if (matched?.preferredCurrency) {
                          setCurrency(matched.preferredCurrency);
                        }
                      }
                    }}
                    className="w-full max-w-full truncate bg-paper-dark border border-bone px-3 py-1.5 text-sm font-serif text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary transition-colors"
                  >
                    {localClients.map((client) => {
                      const isDef = client.id === organization.defaultClientId || client.isDefault === 1;
                      const label = client.companyName ? `${client.companyName} (${client.name})` : client.name;
                      return (
                        <option key={client.id} value={client.id}>
                          {isDef ? `★ ${label} [Default]` : label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {activeClient && (
                  <div className="text-xs font-sans text-ink-secondary space-y-0.5 pl-2 border-l-2 border-bone min-w-0">
                    <p className="font-semibold text-ink-primary [overflow-wrap:anywhere]">
                      {activeClient.email}
                    </p>
                    {activeClient.address && (
                      <p dir="auto" className="break-words">
                        {activeClient.address}
                      </p>
                    )}
                    {activeClient.phone && (
                      <p className="font-mono [overflow-wrap:anywhere]">{activeClient.phone}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Invoice Key Dates & Number Strip */}
        <div
          className={`grid grid-cols-2 ${
            readOnly ? 'sm:grid-cols-3' : 'sm:grid-cols-4'
          } gap-4 p-4 mb-8 bg-paper-dark/70 border border-bone rounded-[1px]`}
        >
          <div>
            <label
              htmlFor="sheet-invoice-number"
              className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary block"
            >
              Invoice No.
            </label>
            {readOnly ? (
              <div className="font-mono text-sm font-bold text-ink-primary mt-1">
                {invoiceNumber}
              </div>
            ) : (
              <input
                id="sheet-invoice-number"
                type="text"
                maxLength={80}
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full bg-transparent font-mono text-sm font-bold text-ink-primary border-b border-transparent hover:border-bone focus:border-ink-primary focus:outline-none px-0 py-0.5 mt-0.5"
              />
            )}
          </div>

          <div>
            <label
              htmlFor="sheet-issue-date"
              className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary block"
            >
              Issue Date
            </label>
            {readOnly ? (
              <div className="font-mono text-xs text-ink-primary mt-1">
                {formatEditorialDate(issueDate)}
              </div>
            ) : (
              <input
                id="sheet-issue-date"
                type="date"
                value={issueDate}
                onChange={(e) => handleIssueDateChange(e.target.value)}
                className="w-full bg-transparent font-mono text-xs text-ink-primary border-b border-transparent hover:border-bone focus:border-ink-primary focus:outline-none px-0 py-0.5 mt-0.5"
              />
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-1">
              <label
                htmlFor="sheet-due-date"
                className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary block"
              >
                Due Date
              </label>
              {!readOnly && (
                <span className="text-[9px] font-mono uppercase tracking-wider text-ink-ghost">
                  {activeTermsDays === 0 ? 'On Receipt' : `+${activeTermsDays}d`}
                </span>
              )}
            </div>
            {readOnly ? (
              <div className="font-mono text-xs text-ink-primary mt-1">
                {formatEditorialDate(dueDate)}
              </div>
            ) : (
              <div>
                <input
                  id="sheet-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-transparent font-mono text-xs text-ink-primary border-b border-transparent hover:border-bone focus:border-ink-primary focus:outline-none px-0 py-0.5 mt-0.5"
                />
                <div className="flex flex-wrap items-center gap-1 mt-1.5">
                  {[5, 10, 15, 30, 60].map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-label={`Set due date to Net ${d} days`}
                      aria-pressed={activeTermsDays === d}
                      onClick={() => {
                        setActiveTermsDays(d);
                        setDueDate(addDaysToDateString(issueDate, d));
                      }}
                      className={`min-h-[24px] px-2 py-0.5 text-[10px] font-mono rounded-[1px] border transition-colors ${
                        activeTermsDays === d
                          ? 'bg-ink-primary text-paper border-ink-primary font-bold'
                          : 'bg-paper-dark/60 text-ink-secondary border-bone hover:border-ink-primary'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {!readOnly && (
            <div>
              <label
                htmlFor="sheet-currency"
                className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary block"
              >
                Ledger Currency
              </label>
              <select
                id="sheet-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-transparent font-mono text-sm font-bold text-ink-primary border-b border-transparent hover:border-bone focus:border-ink-primary focus:outline-none px-0 py-0.5 mt-0.5 cursor-pointer"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
                <option value="CHF">CHF</option>
                <option value="BDT">BDT (৳)</option>
              </select>
            </div>
          )}
        </div>

        {/* LINE ITEM EDITOR */}
        <div className="mb-8">
          <LineItemEditor
            items={items}
            currency={currency}
            onChange={setItems}
            readOnly={readOnly}
          />
        </div>

        {/* TOTALS & BREAKDOWN */}
        <div className="flex flex-col items-end mb-10">
          <div className="w-full max-w-sm space-y-2 border-t border-bone pt-4">
            {/* Subtotal */}
            <div className="flex justify-between items-center gap-3 text-xs font-sans text-ink-secondary">
              <span>Gross Subtotal</span>
              <span className="font-mono tabular-nums whitespace-nowrap font-medium text-ink-primary">
                {formatCentsToCurrency(totals.subtotalCents, currency)}
              </span>
            </div>

            {/* Discount */}
            <div className="flex justify-between items-center text-xs font-sans text-ink-secondary">
              <span className="flex items-center gap-1">
                Discount
                {!readOnly && (
                  <span className="text-[10px] font-mono text-ink-ghost">(in currency)</span>
                )}
              </span>
              {readOnly ? (
                totals.discountCents > 0 ? (
                  <span className="font-mono font-medium text-status-vermilion">
                    -{formatCentsToCurrency(totals.discountCents, currency)}
                  </span>
                ) : (
                  <span className="font-mono text-ink-ghost">—</span>
                )
              ) : (
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs text-ink-ghost">-</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={
                      discountFocused
                        ? discountText
                        : discountCents === 0
                        ? ''
                        : (discountCents / 100).toFixed(2)
                    }
                    placeholder="0.00"
                    onFocus={() => {
                      setDiscountFocused(true);
                      setDiscountText(
                        discountCents === 0
                          ? ''
                          : Number.isInteger(discountCents / 100)
                          ? String(discountCents / 100)
                          : (discountCents / 100).toFixed(2)
                      );
                    }}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (!/^\d*\.?\d{0,2}$/.test(raw)) return;
                      setDiscountText(raw);
                      setDiscountCents(parseCurrencyToCents(raw));
                    }}
                    onBlur={() => {
                      setDiscountFocused(false);
                      setDiscountText('');
                    }}
                    className="w-20 bg-paper-dark border border-bone px-1.5 py-0.5 font-mono text-xs text-right text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary"
                  />
                </div>
              )}
            </div>

            {/* Tax Rate (Basis Points) */}
            <div className="flex justify-between items-center text-xs font-sans text-ink-secondary">
              <span className="flex items-center gap-1">
                Tax
                {!readOnly && (
                  <span className="text-[10px] font-mono text-ink-ghost">
                    ({formatBasisPointsToPercent(taxRateBasisPoints)})
                  </span>
                )}
              </span>
              {readOnly ? (
                <div className="text-right">
                  <span className="font-mono font-medium text-ink-primary">
                    {formatCentsToCurrency(totals.taxAmountCents, currency)}
                  </span>
                  {totals.taxRateBasisPoints > 0 && (
                    <span className="text-[10px] font-mono text-ink-ghost block">
                      ({formatBasisPointsToPercent(totals.taxRateBasisPoints)})
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={taxRateBasisPoints === 0 ? '' : (taxRateBasisPoints / 100).toString()}
                    placeholder="0.00"
                    onChange={(e) => setTaxRateBasisPoints(parsePercentToBasisPoints(e.target.value))}
                    className="w-16 bg-paper-dark border border-bone px-1.5 py-0.5 font-mono text-xs text-right text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary"
                  />
                  <span className="text-xs font-mono text-ink-secondary">%</span>
                  <span className="font-mono text-xs text-ink-primary w-20 text-right">
                    {formatCentsToCurrency(totals.taxAmountCents, currency)}
                  </span>
                </div>
              )}
            </div>

            {/* Total Balance Due */}
            <div className="flex justify-between items-baseline gap-3 pt-3 border-t-2 border-ink-primary">
              <span className="font-serif text-base font-bold uppercase tracking-wider text-ink-primary">
                Total Balance Due
              </span>
              <span className="font-mono tabular-nums whitespace-nowrap text-xl sm:text-2xl font-bold text-ink-primary">
                {formatCentsToCurrency(totals.totalCents, currency)}
              </span>
            </div>
          </div>
        </div>

        {/* NOTES & TERMS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 mb-8 bg-paper-dark/50 border-l-2 border-ink-primary rounded-[1px]">
          <div className="min-w-0">
            <label className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary block mb-1">
              Instructions & Notes
            </label>
            {readOnly ? (
              <p
                dir="auto"
                className="text-xs font-sans text-ink-secondary leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]"
              >
                {notes || '—'}
              </p>
            ) : (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                maxLength={4000}
                placeholder="Direct wire instructions, reference codes, or remarks..."
                className="w-full bg-transparent text-xs font-sans text-ink-secondary focus:text-ink-primary placeholder:text-ink-ghost/60 border border-transparent hover:border-bone focus:border-bone focus:bg-paper rounded-[1px] p-1.5 focus:outline-none resize-y min-h-[60px] transition-colors"
              />
            )}
          </div>

          <div className="min-w-0">
            <label className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary block mb-1">
              Terms & Legal Conditions
            </label>
            {readOnly ? (
              <p
                dir="auto"
                className="text-xs font-sans text-ink-secondary leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]"
              >
                {terms || '—'}
              </p>
            ) : (
              <textarea
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                rows={3}
                maxLength={4000}
                placeholder="Payment timeline, late fee policies, governing terms..."
                className="w-full bg-transparent text-xs font-sans text-ink-secondary focus:text-ink-primary placeholder:text-ink-ghost/60 border border-transparent hover:border-bone focus:border-bone focus:bg-paper rounded-[1px] p-1.5 focus:outline-none resize-y min-h-[60px] transition-colors"
              />
            )}
          </div>
        </div>

        {/* TEAR-OFF WIRE TRANSFER REMITTANCE STUB */}
        {(!readOnly || activeBank.showBankDetails) && (
          <div className="relative pt-4 sm:pt-6">
            {!readOnly && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 mb-2 border-b border-bone/60">
                <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-ink-secondary">
                  Bank &amp; Remittance Account
                </span>
                <select
                  aria-label="Select Bank Account for Invoice"
                  value={showBankDetails ? selectedBankAccountId : '__NONE__'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__NONE__') {
                      setShowBankDetails(false);
                    } else {
                      setShowBankDetails(true);
                      setSelectedBankAccountId(val);
                    }
                  }}
                  className="bg-paper-dark border border-bone px-2.5 py-1 text-xs font-mono text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary max-w-full sm:max-w-xs"
                >
                  {bankAccountsList.length > 0 ? (
                    bankAccountsList.map((acc) => {
                      const isDef = acc.isDefault === 1;
                      const detail = acc.bankName ? ` — ${acc.bankName}` : '';
                      return (
                        <option key={acc.id} value={acc.id}>
                          {isDef ? `★ ${acc.label}${detail} [Default]` : `${acc.label}${detail}`}
                        </option>
                      );
                    })
                  ) : (
                    <option value="">
                      {organization.bankName || 'Organization Default Bank Info'}
                    </option>
                  )}
                  <option value="__NONE__">No Bank Info (Omit from Invoice &amp; PDF)</option>
                </select>
              </div>
            )}

            {!activeBank.showBankDetails ? (
              !readOnly && (
                <div className="my-4 p-4 border border-dashed border-bone bg-paper-dark/20 rounded-[1px] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[11px] text-ink-ghost">
                    Bank &amp; wire remittance stub omitted for this invoice (hidden on portal &amp; PDF).
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBankDetails(true)}
                    className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider border border-bone text-ink-secondary hover:text-ink-primary rounded-[1px] shrink-0"
                  >
                    Include Bank Info
                  </button>
                </div>
              )
            ) : (
              <>
                <div className="relative flex items-center justify-center my-4 sm:my-6 gap-2">
                  <div className="flex-1 min-w-[16px] border-t border-dashed border-ink-ghost/60" />
                  <span className="bg-paper px-3 sm:px-4 font-mono text-[8px] sm:text-[9px] uppercase tracking-[0.15em] sm:tracking-[0.25em] text-ink-ghost select-none text-center max-w-full break-words leading-relaxed">
                    &bull; {organization.remittanceStubLabel || 'TEAR-OFF REMITTANCE ADVICE / WIRE INSTRUCTIONS'} &bull;
                  </span>
                  <div className="flex-1 min-w-[16px] border-t border-dashed border-ink-ghost/60" />
                </div>

                <div className="p-3.5 sm:p-5 border border-bone bg-paper-dark/30 rounded-[1px]">
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div className="min-w-0">
                      <span className="text-[9px] font-sans uppercase tracking-wider text-ink-ghost block">
                        Beneficiary Bank
                      </span>
                      <span dir="auto" className="font-mono text-xs font-semibold text-ink-primary [overflow-wrap:anywhere] block">
                        {activeBank.bankName || 'Direct Wire Transfer'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-sans uppercase tracking-wider text-ink-ghost block">
                        Account Holder
                      </span>
                      <span dir="auto" className="font-mono text-xs font-semibold text-ink-primary [overflow-wrap:anywhere] block">
                        {activeBank.accountHolderName || organization.companyName}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-sans uppercase tracking-wider text-ink-ghost block">
                        Routing / Transit / ABA
                      </span>
                      <span className="font-mono text-xs font-semibold text-ink-primary [overflow-wrap:anywhere] block">
                        {activeBank.routingNumber || '—'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-sans uppercase tracking-wider text-ink-ghost block">
                        Account Number
                      </span>
                      <span className="font-mono text-xs font-semibold text-ink-primary [overflow-wrap:anywhere] block">
                        {activeBank.accountNumber || '—'}
                      </span>
                    </div>
                  </div>

                  {(activeBank.swiftBic || activeBank.paymentNotes) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3 pt-3 border-t border-bone/60">
                      {activeBank.swiftBic && (
                        <div className="min-w-0">
                          <span className="text-[9px] font-sans uppercase tracking-wider text-ink-ghost block">
                            SWIFT / BIC Code
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink-primary [overflow-wrap:anywhere] block">
                            {activeBank.swiftBic}
                          </span>
                        </div>
                      )}
                      {activeBank.paymentNotes && (
                        <div className="min-w-0">
                          <span className="text-[9px] font-sans uppercase tracking-wider text-ink-ghost block">
                            Remittance Identifier / Reference
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink-primary [overflow-wrap:anywhere] block">
                            {activeBank.paymentNotes}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* QUICK ADD CLIENT MODAL / DRAWER */}
      {showAddClient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 backdrop-blur-sm p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-add-client-title"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-paper border border-bone shadow-sheet p-6 rounded-[2px]">
            <h3 id="quick-add-client-title" className="font-serif text-xl font-bold text-ink-primary mb-1">
              Add New Client
            </h3>
            <p className="text-xs font-sans text-ink-secondary mb-4">
              Enter primary contact information for invoice delivery.
            </p>

            <form onSubmit={handleCreateClient} className="space-y-3">
              <div>
                <label className="text-[10px] font-sans uppercase tracking-wider text-ink-secondary block mb-1">
                  Contact Name *
                </label>
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="w-full bg-paper-dark border border-bone px-3 py-1.5 text-xs font-sans text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary"
                />
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase tracking-wider text-ink-secondary block mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  placeholder="sarah@metrostudio.com"
                  className="w-full bg-paper-dark border border-bone px-3 py-1.5 text-xs font-sans text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary"
                />
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase tracking-wider text-ink-secondary block mb-1">
                  Company / Organization Name
                </label>
                <input
                  type="text"
                  value={newClientCompany}
                  onChange={(e) => setNewClientCompany(e.target.value)}
                  placeholder="Metro Studio Architecture"
                  className="w-full bg-paper-dark border border-bone px-3 py-1.5 text-xs font-sans text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary"
                />
              </div>

              <div>
                <label className="text-[10px] font-sans uppercase tracking-wider text-ink-secondary block mb-1">
                  Physical Address
                </label>
                <input
                  type="text"
                  value={newClientAddress}
                  onChange={(e) => setNewClientAddress(e.target.value)}
                  placeholder="450 Broadway, Suite 800, New York, NY"
                  className="w-full bg-paper-dark border border-bone px-3 py-1.5 text-xs font-sans text-ink-primary rounded-[1px] focus:outline-none focus:border-ink-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-bone">
                <button
                  type="button"
                  onClick={() => setShowAddClient(false)}
                  className="px-3 py-1.5 text-xs font-mono uppercase tracking-wider text-ink-secondary hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-mono uppercase tracking-wider text-paper bg-ink-primary hover:bg-black rounded-[1px] font-semibold"
                >
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRE-DISPATCH REVIEW & EMAIL COMPOSER STUDIO MODAL */}
      <DispatchInvoiceModal
        key={`${selectedClientId}-${invoiceNumber}-${totals.totalCents}-${dueDate}-${showDispatchStudio}`}
        isOpen={showDispatchStudio}
        isSubmitting={isPending}
        onClose={() => {
          setShowDispatchStudio(false);
          setDispatchError(null);
        }}
        onConfirmDispatch={handleConfirmDispatch}
        onGeneratePortalOnly={handleGeneratePortalOnly}
        dispatchError={dispatchError}
        onClearDispatchError={() => setDispatchError(null)}
        invoiceNumber={invoiceNumber}
        issueDate={issueDate}
        dueDate={dueDate}
        currency={currency}
        items={items}
        totals={totals}
        notes={notes}
        terms={terms}
        organization={organization}
        client={activeClient}
      />

      {/* DISPATCH CONFIRMATION / PIN DETAILS DRAWER */}
      {dispatchInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/85 backdrop-blur-sm p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dispatch-confirm-title"
        >
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-paper border border-bone shadow-sheet p-6 sm:p-8 rounded-[2px] text-ink-primary">
            <div className="text-center pb-4 border-b border-bone">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-status-hunter font-bold">
                &bull; INVOICE DISPATCHED &bull;
              </span>
              <h3 id="dispatch-confirm-title" className="font-serif text-2xl font-bold mt-1 text-ink-primary">
                Secure Delivery Portal Generated
              </h3>
              <p className="text-xs font-sans text-ink-secondary mt-1">
                {dispatchInfo.emailStatus}
              </p>
              {dispatchInfo.recipients && (
                <div className="mt-2 text-[11px] font-mono text-ink-secondary">
                  <div>
                    <span className="uppercase text-ink-ghost">To:</span>{' '}
                    <span className="font-bold text-ink-primary">
                      {dispatchInfo.recipients.to.join(', ')}
                    </span>
                  </div>
                  {dispatchInfo.recipients.cc.length > 0 && (
                    <div>
                      <span className="uppercase text-ink-ghost">CC:</span>{' '}
                      <span>{dispatchInfo.recipients.cc.join(', ')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="my-6 p-4 bg-[#ECE6DC] border border-dashed border-[#5C5E62] rounded-[2px] text-center">
              <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-ink-secondary mb-1">
                Client Verification Passcode (PIN)
              </div>
              <div className="flex items-center justify-center gap-3 my-1">
                <div className="font-mono text-3xl font-bold tracking-[0.3em] text-status-vermilion select-all">
                  {dispatchInfo.passcode}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(dispatchInfo.passcode);
                  }}
                  title="Copy 6-Digit PIN"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider bg-ink-primary text-paper rounded-[1px] hover:bg-black transition-colors"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy PIN</span>
                </button>
              </div>
              <p className="text-[11px] font-sans text-ink-secondary mt-2">
                The recipient can copy-paste or enter this 6-digit PIN on the access envelope to view the invoice.
              </p>
            </div>

            <div className="space-y-3 mb-6">
              <label
                htmlFor="portal-url-readonly"
                className="text-[10px] font-mono uppercase tracking-wider text-ink-secondary block"
              >
                Secure Portal Link:
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="portal-url-readonly"
                  type="text"
                  readOnly
                  value={dispatchInfo.viewUrl}
                  className="w-full bg-paper-dark border border-bone px-3 py-1.5 font-mono text-xs text-ink-primary rounded-[1px] select-all"
                />
                <button
                  type="button"
                  aria-label="Copy portal URL to clipboard"
                  onClick={() => {
                    navigator.clipboard.writeText(dispatchInfo.viewUrl);
                    setFeedbackMessage({ type: 'success', text: 'Portal URL copied to clipboard.' });
                  }}
                  className="min-w-[36px] min-h-[34px] inline-flex items-center justify-center px-3 py-1.5 text-xs font-mono uppercase tracking-wider bg-ink-primary text-paper rounded-[1px] hover:bg-black transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-bone">
              <a
                href={dispatchInfo.viewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-ink-primary hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open View Portal as Recipient</span>
              </a>

              <button
                type="button"
                onClick={() => setDispatchInfo(null)}
                className="px-5 py-2 text-xs font-mono uppercase tracking-wider text-paper bg-ink-primary hover:bg-black rounded-[1px] font-bold transition-colors"
              >
                Close & Return
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE INVOICE CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 backdrop-blur-sm p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheet-delete-confirm-title"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-paper text-ink-primary border border-bone shadow-sheet rounded-[2px] p-6 relative">
            <div className="border-b border-bone pb-3 mb-4">
              <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-status-vermilion block">
                ARCHIVAL EXPUNGEMENT
              </span>
              <h3 id="sheet-delete-confirm-title" className="font-serif text-xl font-bold text-ink-primary">
                Delete Invoice {invoiceNumber}?
              </h3>
            </div>

            <p className="text-xs font-sans text-ink-secondary leading-relaxed mb-6">
              This will permanently remove invoice{' '}
              <span className="font-mono font-bold text-ink-primary">{invoiceNumber}</span> and
              all associated line items from your ledger. This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-bone">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isPending}
                className="px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider text-ink-secondary hover:text-ink-primary transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteInvoice}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-mono uppercase tracking-wider bg-status-vermilion text-paper hover:opacity-90 rounded-[1px] font-bold transition-all shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isPending ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

