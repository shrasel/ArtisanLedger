import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F0EBE1' },
    { media: '(prefers-color-scheme: dark)', color: '#111215' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL('https://artledger.link'),
  title: 'Artisan Ledger — Professional invoicing for independent firms',
  description:
    'Create polished invoices, organize client records, and securely share documents from one focused workspace.',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-light.svg', media: '(prefers-color-scheme: light)', type: 'image/svg+xml' },
      { url: '/favicon-dark.svg', media: '(prefers-color-scheme: dark)', type: 'image/svg+xml' },
      { url: '/favicon-light-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-light-16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
    shortcut: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className=""
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const scheme = localStorage.getItem("color-scheme");
                const isDark = scheme === "dark" || (!scheme && window.matchMedia("(prefers-color-scheme: dark)").matches);
                const meta = document.querySelector('meta[name="color-scheme"]');
                if (scheme && meta) meta.content = scheme;
                if (isDark) {
                  document.documentElement.classList.add("dark");
                } else {
                  document.documentElement.classList.remove("dark");
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-obsidian text-paper font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only fixed top-3 left-3 z-[100] px-4 py-2 bg-bone text-obsidian font-mono text-xs font-bold uppercase tracking-widest rounded-[2px] shadow-md"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
