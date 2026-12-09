/*
 * One-way, idempotent importer. It never mutates the SQLite source database.
 * Run with Node 20+ and DATABASE_URL set to an empty Neon database.
 */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { neon } = require('@neondatabase/serverless');

const tables = [
  { name: 'users', columns: ['id', 'email', 'password_hash', 'full_name', 'created_at'] },
  { name: 'organizations', columns: ['id', 'user_id', 'entity_type', 'company_name', 'principal_name', 'letterhead_title', 'letterhead_tagline', 'logo_url', 'tax_id', 'email', 'phone', 'address_line', 'city', 'state', 'postal_code', 'country', 'bank_name', 'account_holder_name', 'routing_number', 'account_number', 'swift_bic', 'payment_notes', 'remittance_stub_label', 'default_currency', 'default_terms', 'default_custom_terms_days', 'default_client_id', 'invoice_prefix', 'next_invoice_number', 'default_tax_rate_basis_points', 'email_delivery_provider', 'resend_api_key', 'smtp_host', 'smtp_port', 'smtp_secure', 'custom_smtp_user', 'custom_smtp_pass', 'smtp_user', 'smtp_pass', 'email_from', 'test_recipient_email', 'created_at'] },
  { name: 'clients', columns: ['id', 'org_id', 'name', 'company_name', 'email', 'address', 'phone', 'preferred_currency', 'is_default', 'created_at'] },
  { name: 'bank_accounts', columns: ['id', 'org_id', 'label', 'bank_name', 'account_holder_name', 'routing_number', 'account_number', 'swift_bic', 'payment_notes', 'is_default', 'created_at'] },
  { name: 'invoices', columns: ['id', 'org_id', 'client_id', 'bank_account_id', 'show_bank_details', 'invoice_number', 'status', 'issue_date', 'due_date', 'currency', 'subtotal_cents', 'discount_cents', 'tax_rate_basis_points', 'tax_amount_cents', 'total_cents', 'notes', 'terms_conditions', 'access_token', 'access_passcode', 'last_viewed_at', 'sent_at', 'created_at'] },
  { name: 'invoice_items', columns: ['id', 'invoice_id', 'description', 'quantity', 'unit_price_cents', 'total_cents', 'sort_order'] },
];

function getArg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');

  const sourcePath = path.resolve(getArg('--source', path.join(process.cwd(), 'ledger.db')));
  if (!fs.existsSync(sourcePath)) throw new Error(`SQLite source not found: ${sourcePath}`);

  const sqlite = new Database(sourcePath, { readonly: true, fileMustExist: true });
  const sql = neon(process.env.DATABASE_URL);
  const migration = fs.readFileSync(path.join(process.cwd(), 'drizzle/0000_neon_initial.sql'), 'utf8');
  for (const statement of migration.split(/;\s*\n/).map((item) => item.trim()).filter(Boolean)) {
    await sql.query(statement);
  }

  if (process.argv.includes('--schema-only')) {
    console.log(JSON.stringify({ schema: 'applied', source: 'not imported' }, null, 2));
    sqlite.close();
    return;
  }

  const sourceCounts = {};
  for (const { name } of tables) {
    sourceCounts[name] = sqlite.prepare(`SELECT COUNT(*) AS count FROM ${name}`).get().count;
    const remote = await sql.query(`SELECT COUNT(*)::int AS count FROM ${name}`);
    if (Number(remote[0].count) > 0 && Number(remote[0].count) !== sourceCounts[name]) {
      throw new Error(`Refusing to merge into non-empty ${name}; target has ${remote[0].count}, source has ${sourceCounts[name]}.`);
    }
  }

  for (const { name, columns } of tables) {
    const rows = sqlite.prepare(`SELECT ${columns.join(', ')} FROM ${name}`).all();
    const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
    const statement = `INSERT INTO ${name} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING`;
    for (const row of rows) await sql.query(statement, columns.map((column) => row[column]));
  }

  const verification = {};
  for (const { name } of tables) {
    const remote = await sql.query(`SELECT COUNT(*)::int AS count FROM ${name}`);
    verification[name] = Number(remote[0].count);
    if (verification[name] !== sourceCounts[name]) {
      throw new Error(`Count mismatch for ${name}: source ${sourceCounts[name]}, target ${verification[name]}.`);
    }
  }

  console.log(JSON.stringify({ source: sourcePath, counts: verification, verified: true }, null, 2));
  sqlite.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
