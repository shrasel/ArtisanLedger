import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['better-sqlite3', '@react-pdf/renderer'],
  // PDFKit loads standard fonts dynamically, so Next's tracer cannot discover them.
  outputFileTracingIncludes: {
    '/api/invoices/*/pdf': ['./node_modules/pdfkit/js/standard-fonts/**/*'],
    '/api/invoices/*/dispatch': ['./node_modules/pdfkit/js/standard-fonts/**/*'],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb',
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;


