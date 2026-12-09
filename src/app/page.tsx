import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import {
  FileText,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Scale,
} from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { ArtisanLogo } from '@/components/brand/ArtisanLogo';
import { PublicInvoicePlayground } from '@/components/marketing/PublicInvoicePlayground';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getSession();

  if (session) {
    if (!session.organization) {
      redirect('/onboarding');
    } else {
      redirect('/invoices');
    }
  }

  return (
    <div className="min-h-screen bg-obsidian text-paper flex flex-col font-sans selection:bg-status-brass selection:text-obsidian">
      {/* Top Archival Header */}
      <header className="border-b border-obsidian-border bg-obsidian-light/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <ArtisanLogo size="sm" />
            <span className="font-serif text-base sm:text-lg font-bold tracking-tight text-paper truncate">
              Artisan Ledger
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <ThemeToggle />
            <Link
              href="/login"
              className="px-2 py-2 text-[11px] sm:text-xs font-mono uppercase tracking-wider text-bone-dark hover:text-paper transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-2.5 sm:px-4 py-2 text-[10px] sm:text-xs font-mono uppercase tracking-wider sm:tracking-widest text-obsidian bg-bone hover:bg-paper font-bold rounded-[2px] shadow-sm transition-colors whitespace-nowrap"
            >
              <span className="sm:hidden">Start &rarr;</span>
              <span className="hidden sm:inline">Get started &rarr;</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex flex-col">
        {/* Hero Section */}
        <section className="py-12 sm:py-16 md:py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-obsidian-light border border-obsidian-border rounded-full text-[10px] font-mono uppercase tracking-[0.2em] text-status-brass mb-6">
            <Scale className="w-3 h-3" aria-hidden="true" />
            <span>Clear invoicing for independent firms</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-6xl font-bold tracking-tight text-paper leading-[1.1] mb-6">
            Invoices that feel as considered <br className="hidden sm:inline" />
            <span className="italic font-normal text-ink-secondary dark:text-bone">as the work behind them.</span>
          </h1>

          <p className="font-sans text-sm sm:text-base text-bone-dark max-w-2xl mx-auto leading-relaxed mb-10">
            Create polished invoices, keep client records organized, and share documents securely—all from one focused workspace.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-bone hover:bg-paper text-obsidian font-mono text-xs uppercase tracking-[0.2em] font-bold rounded-[2px] shadow-sheet transition-colors"
            >
              <span>Create an account</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-obsidian-light hover:bg-obsidian-border border border-obsidian-border text-paper font-mono text-xs uppercase tracking-[0.2em] rounded-[2px] transition-colors"
            >
              <span>Sign in</span>
            </Link>
          </div>
        </section>

      <PublicInvoicePlayground />

      {/* Feature Pillar Highlights */}
      <section className="border-t border-obsidian-border bg-obsidian-light py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 border border-obsidian-border bg-obsidian rounded-[2px] space-y-3">
            <div className="w-8 h-8 rounded-sm bg-status-brass/10 border border-status-brass/30 text-status-brass flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h2 className="font-serif text-lg font-bold text-paper">
              Thoughtful invoices
            </h2>
            <p className="text-xs font-sans text-bone-dark leading-relaxed">
              Edit every detail in one place, with line items and totals that update as you work.
            </p>
          </div>

          <div className="p-6 border border-obsidian-border bg-obsidian rounded-[2px] space-y-3">
            <div className="w-8 h-8 rounded-sm bg-status-vermilion/10 border border-status-vermilion/30 text-status-vermilion flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-lg font-bold text-paper">
              Secure client access
            </h2>
            <p className="text-xs font-sans text-bone-dark leading-relaxed">
              Share a private link protected by a six-digit PIN, so clients can view their invoice with confidence.
            </p>
          </div>

          <div className="p-6 border border-obsidian-border bg-obsidian rounded-[2px] space-y-3">
            <div className="w-8 h-8 rounded-sm bg-status-hunter/10 border border-status-hunter/30 text-status-hunter flex items-center justify-center">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-lg font-bold text-paper">
              Faster first drafts
            </h2>
            <p className="text-xs font-sans text-bone-dark leading-relaxed">
              Describe an invoice in plain language, then review and refine the generated draft before sending.
            </p>
          </div>
        </div>
      </section>
      </main>

      {/* Bottom Footer */}
      <footer className="mt-auto border-t border-obsidian-border py-8 px-4 text-center text-xs font-mono text-ink-ghost">
        <p className="tracking-widest uppercase text-[10px]">
          Artisan Ledger &bull; Professional invoicing for independent firms
        </p>
        <nav aria-label="Legal" className="mt-3 flex items-center justify-center gap-4 text-[10px] uppercase tracking-wider">
          <Link href="/privacy" className="hover:text-paper transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-paper transition-colors">Terms</Link>
        </nav>
      </footer>
    </div>
  );
}

