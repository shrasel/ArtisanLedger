import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'ledger.db');

// Ensure parent directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Global cached connection for Next.js hot-reloading in development
declare global {
  // eslint-disable-next-line no-var
  var _sqliteDb: Database.Database | undefined;
}

const sqlite = global._sqliteDb || new Database(dbPath, { timeout: 10000 });
if (process.env.NODE_ENV !== 'production') {
  global._sqliteDb = sqlite;
}

// Enable WAL mode, busy timeout, foreign keys as required by principles
sqlite.pragma('busy_timeout = 10000');
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

// Initialize database tables if not already present
try {
  const tableCheck = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
    .get();

  if (!tableCheck) {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        full_name TEXT,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );

      CREATE TABLE IF NOT EXISTS organizations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        company_name TEXT NOT NULL,
        logo_url TEXT,
        tax_id TEXT,
        email TEXT,
        phone TEXT,
        address_line TEXT,
        city TEXT,
        state TEXT,
        postal_code TEXT,
        country TEXT DEFAULT 'US',
        bank_name TEXT,
        account_holder_name TEXT,
        routing_number TEXT,
        account_number TEXT,
        swift_bic TEXT,
        payment_notes TEXT,
        default_currency TEXT DEFAULT 'USD',
        default_terms TEXT DEFAULT 'NET_30',
        default_custom_terms_days INTEGER DEFAULT 14,
        default_client_id TEXT,
        invoice_prefix TEXT DEFAULT 'INV-',
        next_invoice_number INTEGER DEFAULT 1001,
        default_tax_rate_basis_points INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );

      CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        company_name TEXT,
        email TEXT NOT NULL,
        address TEXT,
        phone TEXT,
        is_default INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );

      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        client_id TEXT NOT NULL REFERENCES clients(id),
        invoice_number TEXT NOT NULL,
        status TEXT DEFAULT 'DRAFT',
        issue_date TEXT NOT NULL,
        due_date TEXT NOT NULL,
        currency TEXT DEFAULT 'USD',
        subtotal_cents INTEGER NOT NULL DEFAULT 0,
        discount_cents INTEGER DEFAULT 0,
        tax_rate_basis_points INTEGER DEFAULT 0,
        tax_amount_cents INTEGER DEFAULT 0,
        total_cents INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        terms_conditions TEXT,
        access_token TEXT NOT NULL UNIQUE,
        access_passcode TEXT,
        last_viewed_at TEXT,
        sent_at TEXT,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      );

      CREATE TABLE IF NOT EXISTS invoice_items (
        id TEXT PRIMARY KEY,
        invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_price_cents INTEGER NOT NULL DEFAULT 0,
        total_cents INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_invoices_token ON invoices(access_token);
      CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(org_id);
      CREATE INDEX IF NOT EXISTS idx_clients_org ON clients(org_id);
      CREATE INDEX IF NOT EXISTS idx_items_invoice ON invoice_items(invoice_id);
    `);
  }
  // Safe idempotent column additions for existing installations
  try {
    sqlite.exec('ALTER TABLE clients ADD COLUMN is_default INTEGER DEFAULT 0;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN default_client_id TEXT;');
  } catch {}
  try {
    sqlite.exec("ALTER TABLE organizations ADD COLUMN entity_type TEXT DEFAULT 'FIRM';");
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN principal_name TEXT;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN letterhead_title TEXT;');
  } catch {}
  try {
    sqlite.exec(
      "ALTER TABLE organizations ADD COLUMN letterhead_tagline TEXT DEFAULT 'ARCHIVAL FINANCIAL DOCUMENT • CERTIFIED LEDGER';"
    );
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN resend_api_key TEXT;');
  } catch {}
  try {
    sqlite.exec(
      'ALTER TABLE organizations ADD COLUMN email_from TEXT DEFAULT "Artisan Ledger <onboarding@resend.dev>";'
    );
  } catch {}
  try {
    sqlite.exec(
      "ALTER TABLE organizations ADD COLUMN test_recipient_email TEXT DEFAULT 'shahjahan.rasell@gmail.com';"
    );
  } catch {}
  try {
    sqlite.exec(
      'ALTER TABLE organizations ADD COLUMN default_custom_terms_days INTEGER DEFAULT 14;'
    );
  } catch {}
  try {
    sqlite.exec(
      "ALTER TABLE organizations ADD COLUMN email_delivery_provider TEXT DEFAULT 'RESEND';"
    );
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN smtp_user TEXT;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN smtp_pass TEXT;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN smtp_host TEXT;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN smtp_port INTEGER DEFAULT 587;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN smtp_secure INTEGER DEFAULT 0;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN custom_smtp_user TEXT;');
  } catch {}
  try {
    sqlite.exec('ALTER TABLE organizations ADD COLUMN custom_smtp_pass TEXT;');
  } catch {}
  try {
    sqlite.exec(
      `UPDATE organizations
       SET custom_smtp_user = smtp_user,
           custom_smtp_pass = smtp_pass
       WHERE email_delivery_provider = 'CUSTOM_SMTP'
         AND (custom_smtp_user IS NULL OR custom_smtp_user = '')
         AND smtp_user IS NOT NULL
         AND smtp_user != ''
         AND LOWER(smtp_user) NOT LIKE '%@gmail.com'
         AND LOWER(smtp_user) NOT LIKE '%@googlemail.com';`
    );
  } catch {}
  try {
    sqlite.exec(
      "ALTER TABLE organizations ADD COLUMN remittance_stub_label TEXT DEFAULT 'TEAR-OFF REMITTANCE ADVICE / WIRE INSTRUCTIONS';"
    );
  } catch {}

  // Multi-bank accounts table & per-invoice bank selection migrations
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS bank_accounts (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      bank_name TEXT,
      account_holder_name TEXT,
      routing_number TEXT,
      account_number TEXT,
      swift_bic TEXT,
      payment_notes TEXT,
      is_default INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
    );
    CREATE INDEX IF NOT EXISTS idx_bank_accounts_org ON bank_accounts(org_id);
  `);

  const invoiceCols = sqlite.prepare('PRAGMA table_info(invoices)').all() as Array<{ name: string }>;
  if (!invoiceCols.some((c) => c.name === 'bank_account_id')) {
    sqlite.exec('ALTER TABLE invoices ADD COLUMN bank_account_id TEXT;');
  }
  if (!invoiceCols.some((c) => c.name === 'show_bank_details')) {
    sqlite.exec('ALTER TABLE invoices ADD COLUMN show_bank_details INTEGER DEFAULT 1;');
  }

  const clientCols = sqlite.prepare('PRAGMA table_info(clients)').all() as Array<{ name: string }>;
  if (!clientCols.some((c) => c.name === 'preferred_currency')) {
    sqlite.exec('ALTER TABLE clients ADD COLUMN preferred_currency TEXT;');
  }

  // One-time backfill: migrate legacy organization bank fields into bank_accounts if none exist yet
  const orgsToMigrate = sqlite
    .prepare(
      `SELECT id, bank_name, account_holder_name, routing_number, account_number, swift_bic, payment_notes
       FROM organizations
       WHERE (bank_name IS NOT NULL AND bank_name != '')
          OR (account_number IS NOT NULL AND account_number != '')
          OR (routing_number IS NOT NULL AND routing_number != '')`
    )
    .all() as Array<{
    id: string;
    bank_name: string | null;
    account_holder_name: string | null;
    routing_number: string | null;
    account_number: string | null;
    swift_bic: string | null;
    payment_notes: string | null;
  }>;

  for (const org of orgsToMigrate) {
    const existingCount = sqlite
      .prepare('SELECT COUNT(*) as cnt FROM bank_accounts WHERE org_id = ?')
      .get(org.id) as { cnt: number };

    if (existingCount.cnt === 0) {
      sqlite
        .prepare(
          `INSERT INTO bank_accounts (
            id, org_id, label, bank_name, account_holder_name, routing_number, account_number, swift_bic, payment_notes, is_default
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .run(
          crypto.randomUUID(),
          org.id,
          org.bank_name ? `${org.bank_name} Primary` : 'Primary Account',
          org.bank_name,
          org.account_holder_name,
          org.routing_number,
          org.account_number,
          org.swift_bic,
          org.payment_notes
        );
    }
  }
} catch (err: any) {
  if (err?.code !== 'SQLITE_BUSY') {
    console.error('Database init warning:', err);
  }
}

export const db = drizzle(sqlite, { schema });
export { sqlite };
