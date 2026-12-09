import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ArtisanLogo } from '@/components/brand/ArtisanLogo';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

interface LegalPageFrameProps {
  title: string;
  updated: string;
  children: React.ReactNode;
}

export function LegalPageFrame({ title, updated, children }: LegalPageFrameProps) {
  return (
    <div className="min-h-screen bg-obsidian font-sans text-paper">
      <header className="border-b border-obsidian-border bg-obsidian-light">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <ArtisanLogo size="sm" />
            <span className="truncate font-serif text-lg font-bold tracking-tight text-paper">Artisan Ledger</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-bone-dark transition-colors hover:text-paper"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Home
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
        <article className="rounded-[2px] border border-bone bg-paper px-6 py-8 text-ink-primary shadow-sheet sm:px-12 sm:py-12">
          <header className="mb-10 border-b-2 border-ink-primary pb-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-secondary">Artisan Ledger · artledger.link</p>
            <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
            <p className="mt-3 text-sm text-ink-secondary">Last updated: {updated}</p>
          </header>

          <div className="legal-copy space-y-8 text-sm leading-7 text-ink-secondary">{children}</div>
        </article>
      </main>

      <footer className="border-t border-obsidian-border px-4 py-8 text-center font-mono text-[10px] uppercase tracking-widest text-ink-ghost">
        <Link href="/privacy" className="hover:text-paper">Privacy</Link>
        <span className="mx-3">·</span>
        <Link href="/terms" className="hover:text-paper">Terms</Link>
      </footer>
    </div>
  );
}
