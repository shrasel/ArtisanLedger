CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text,
  created_at text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS organizations (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type text DEFAULT 'FIRM',
  company_name text NOT NULL,
  principal_name text,
  letterhead_title text,
  letterhead_tagline text DEFAULT 'ARCHIVAL FINANCIAL DOCUMENT • CERTIFIED LEDGER',
  logo_url text,
  tax_id text,
  email text,
  phone text,
  address_line text,
  city text,
  state text,
  postal_code text,
  country text DEFAULT 'US',
  bank_name text,
  account_holder_name text,
  routing_number text,
  account_number text,
  swift_bic text,
  payment_notes text,
  remittance_stub_label text DEFAULT 'TEAR-OFF REMITTANCE ADVICE / WIRE INSTRUCTIONS',
  default_currency text DEFAULT 'USD',
  default_terms text DEFAULT 'NET_30',
  default_custom_terms_days integer DEFAULT 14,
  default_client_id text,
  invoice_prefix text DEFAULT 'INV-',
  next_invoice_number integer DEFAULT 1001,
  default_tax_rate_basis_points integer DEFAULT 0,
  email_delivery_provider text DEFAULT 'RESEND',
  resend_api_key text,
  smtp_host text,
  smtp_port integer DEFAULT 587,
  smtp_secure integer DEFAULT 0,
  custom_smtp_user text,
  custom_smtp_pass text,
  smtp_user text,
  smtp_pass text,
  email_from text DEFAULT 'Artisan Ledger <onboarding@resend.dev>',
  test_recipient_email text DEFAULT 'shahjahan.rasell@gmail.com',
  created_at text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
  id text PRIMARY KEY,
  org_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  company_name text,
  email text NOT NULL,
  address text,
  phone text,
  preferred_currency text,
  is_default integer DEFAULT 0,
  created_at text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bank_accounts (
  id text PRIMARY KEY,
  org_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  label text NOT NULL,
  bank_name text,
  account_holder_name text,
  routing_number text,
  account_number text,
  swift_bic text,
  payment_notes text,
  is_default integer DEFAULT 0,
  created_at text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
  id text PRIMARY KEY,
  org_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id text NOT NULL REFERENCES clients(id),
  bank_account_id text REFERENCES bank_accounts(id) ON DELETE SET NULL,
  show_bank_details integer DEFAULT 1,
  invoice_number text NOT NULL,
  status text DEFAULT 'DRAFT',
  issue_date text NOT NULL,
  due_date text NOT NULL,
  currency text DEFAULT 'USD',
  subtotal_cents integer NOT NULL DEFAULT 0,
  discount_cents integer DEFAULT 0,
  tax_rate_basis_points integer DEFAULT 0,
  tax_amount_cents integer DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  notes text,
  terms_conditions text,
  access_token text NOT NULL UNIQUE,
  access_passcode text,
  last_viewed_at text,
  sent_at text,
  created_at text DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id text PRIMARY KEY,
  invoice_id text NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price_cents integer NOT NULL DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  sort_order integer DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_invoices_token ON invoices(access_token);
CREATE INDEX IF NOT EXISTS idx_invoices_org ON invoices(org_id);
CREATE INDEX IF NOT EXISTS idx_clients_org ON clients(org_id);
CREATE INDEX IF NOT EXISTS idx_bank_accounts_org ON bank_accounts(org_id);
CREATE INDEX IF NOT EXISTS idx_items_invoice ON invoice_items(invoice_id);
