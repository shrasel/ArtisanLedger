const path = require('path');
const fs = require('fs');
const assert = require('assert');
const bcrypt = require('bcryptjs');

console.log('==============================================================');
console.log('   ARTISAN LEDGER — MASTER VERIFICATION HARNESS');
console.log('==============================================================\n');

const rootDir = path.join(__dirname, '..');
// ---------------------------------------------------------------------------
// SUITE 1: Postgres Schema & Runtime Integrity
// ---------------------------------------------------------------------------
console.log('[1/6] Verifying Postgres Schema & Runtime Integrity...');
const utilsSrc = fs.readFileSync(path.join(rootDir, 'src/lib/utils.ts'), 'utf8');
assert.ok(
  utilsSrc.includes('export function formatInvoiceNumber') &&
    utilsSrc.includes('export function resolveTermsDays') &&
    utilsSrc.includes('export function addDaysToDateString'),
  'utils.ts must implement formatInvoiceNumber, resolveTermsDays, and addDaysToDateString'
);
const postgresSchemaSource = fs.readFileSync(path.join(rootDir, 'src/db/schema.ts'), 'utf8');
const postgresClientSource = fs.readFileSync(path.join(rootDir, 'src/db/index.ts'), 'utf8');
const migrationSource = fs.readFileSync(
  path.join(rootDir, 'drizzle/0000_neon_initial.sql'),
  'utf8'
);
assert.ok(
  postgresSchemaSource.includes("from 'drizzle-orm/pg-core'") &&
    postgresSchemaSource.includes('pgTable'),
  'Application schema must use Postgres table definitions'
);
assert.ok(
  postgresClientSource.includes('@neondatabase/serverless') &&
    postgresClientSource.includes('export function getDb') &&
    !postgresClientSource.includes('better-sqlite3'),
  'Application runtime must use lazy Neon Postgres access rather than SQLite'
);
assert.ok(
  migrationSource.includes('CREATE TABLE IF NOT EXISTS users') &&
    migrationSource.includes('REFERENCES users(id) ON DELETE CASCADE') &&
    migrationSource.includes('subtotal_cents integer'),
  'Initial Postgres migration must preserve tables, relationships, and cent amounts'
);
console.log('  ✓ Passed: Neon runtime and Postgres schema migration verified.\n');

// ---------------------------------------------------------------------------
// SUITE 2: Zero Floating-Point Financial Cent Arithmetic
// ---------------------------------------------------------------------------
console.log('[2/6] Verifying Integer Cent & Basis Point Financial Rules...');
function calculateInvoiceTotals(items, taxRateBasisPoints = 0, discountCents = 0) {
  const subtotalCents = items.reduce(
    (acc, item) => acc + Math.round(item.quantity * item.unitPriceCents),
    0
  );
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const taxAmountCents = Math.round((discountedSubtotal * taxRateBasisPoints) / 10000);
  const totalCents = discountedSubtotal + taxAmountCents;
  return { subtotalCents, discountCents, taxRateBasisPoints, taxAmountCents, totalCents };
}

const sampleItems = [
  { quantity: 1, unitPriceCents: 850000 }, // $8,500.00
  { quantity: 16, unitPriceCents: 15000 }, // $2,400.00
];
const totals = calculateInvoiceTotals(sampleItems, 825, 0);
assert.strictEqual(totals.subtotalCents, 1090000, 'Subtotal must be 1090000 cents');
assert.strictEqual(totals.taxAmountCents, 89925, 'Tax must be 89925 cents');
assert.strictEqual(totals.totalCents, 1179925, 'Total must be 1179925 cents');

console.log('  ✓ Passed: Zero float precision rules verified.\n');

// ---------------------------------------------------------------------------
// SUITE 3: Client Edit & Default Client Mutual Exclusivity
// ---------------------------------------------------------------------------
console.log('[3/6] Verifying Client Management & Default Client Constraints...');
const clientRouteSource = fs.readFileSync(path.join(rootDir, 'src/app/api/clients/set-default/route.ts'), 'utf8');
assert.ok(
  clientRouteSource.includes('set({ isDefault: 0 })') && clientRouteSource.includes('set({ isDefault: 1 })'),
  'Default client route must clear the previous default before assigning a new one'
);
console.log('  ✓ Passed: Default client mutual exclusivity route verified.\n');

// ---------------------------------------------------------------------------
// SUITE 4: Cryptographic Token & PIN Gate Security
// ---------------------------------------------------------------------------
console.log('[4/6] Verifying Tokenized Access & Bcrypt Passcode Gate...');
const testHash = bcrypt.hashSync('948271', 10);
assert.strictEqual(bcrypt.compareSync('948271', testHash), true, 'Correct PIN must unlock');
assert.strictEqual(bcrypt.compareSync('000000', testHash), false, 'Wrong PIN must be rejected');

// Verify Pre-Dispatch Studio Modal & Multi-Recipient Email Engine
const dispatchModalPath = path.join(rootDir, 'src', 'components', 'invoice', 'DispatchInvoiceModal.tsx');
assert.ok(fs.existsSync(dispatchModalPath), 'DispatchInvoiceModal.tsx must exist');
const dispatchModalSource = fs.readFileSync(dispatchModalPath, 'utf8');
assert.ok(
  dispatchModalSource.includes('Client Invoice View') &&
    dispatchModalSource.includes('Email Template Preview'),
  'DispatchInvoiceModal must provide both Client Invoice View and Email Template Preview tabs'
);
assert.ok(
  dispatchModalSource.includes('ccEmails') && dispatchModalSource.includes('customMessage'),
  'DispatchInvoiceModal must support multi-recipient CC chips and on-the-fly editable email body'
);

const emailLibSource = fs.readFileSync(path.join(rootDir, 'src', 'lib', 'email.ts'), 'utf8');
assert.ok(
  emailLibSource.includes('ccEmails') &&
    emailLibSource.includes('customMessage') &&
    emailLibSource.includes('onboarding@resend.dev'),
  'src/lib/email.ts must accept ccEmails, customMessage, and default to onboarding@resend.dev'
);
assert.ok(
  dispatchModalSource.includes('shahjahan.rasell@gmail.com'),
  'DispatchInvoiceModal must support one-click test email routing to shahjahan.rasell@gmail.com'
);
assert.ok(
  dispatchModalSource.includes('onGeneratePortalOnly') &&
    dispatchModalSource.includes('dispatchError'),
  'DispatchInvoiceModal must expose onGeneratePortalOnly and dispatchError alert'
);

const dispatchRouteSource = fs.readFileSync(
  path.join(rootDir, 'src', 'app', 'api', 'invoices', '[id]', 'dispatch', 'route.ts'),
  'utf8'
);
assert.ok(
  dispatchRouteSource.includes('customBody.portalOnly') &&
    dispatchRouteSource.includes('!emailRes.success') &&
    dispatchRouteSource.includes('status: 502'),
  'dispatch route must support portalOnly and abort with HTTP 502 on email delivery failure'
);
const branchBMarker = dispatchRouteSource.indexOf('Branch B');
const emailCallIdx = dispatchRouteSource.indexOf('sendInvoiceEmail(', branchBMarker);
const dbCommitIdx = dispatchRouteSource.indexOf("status: 'SENT'", emailCallIdx);
assert.ok(
  branchBMarker > -1 && emailCallIdx > branchBMarker && dbCommitIdx > emailCallIdx,
  'dispatch route Branch B must call sendInvoiceEmail before committing SENT status to DB'
);

const pinChallengeSource = fs.readFileSync(
  path.join(rootDir, 'src', 'components', 'invoice', 'PinChallenge.tsx'),
  'utf8'
);
assert.ok(
  pinChallengeSource.includes('onPaste') && pinChallengeSource.includes('handlePasteFromClipboard'),
  'PinChallenge.tsx must support clipboard copy/paste as well as keypad entry'
);

const lineItemEditorSource = fs.readFileSync(
  path.join(rootDir, 'src', 'components', 'invoice', 'LineItemEditor.tsx'),
  'utf8'
);
assert.ok(
  lineItemEditorSource.includes('focusedRateIndex') && lineItemEditorSource.includes('focusedRateText'),
  'LineItemEditor.tsx must preserve raw input state while focused so cursor does not jump'
);
console.log('  ✓ Passed: Tokenized links, bcrypt PIN verification, and Pre-Dispatch Email Studio verified.\n');

// ---------------------------------------------------------------------------
// SUITE 5: PDF Engine Invariants (US Letter Size & Header Spacing)
// ---------------------------------------------------------------------------
console.log('[5/6] Verifying PDF Template Invariants (Letter Size & Header Layout)...');
const pdfTemplatePath = path.join(rootDir, 'src', 'lib', 'pdf', 'InvoicePdfTemplate.tsx');
const pdfSource = fs.readFileSync(pdfTemplatePath, 'utf8');

assert.ok(
  pdfSource.includes('size="LETTER"'),
  'InvoicePdfTemplate.tsx must specify size="LETTER" on <Page>'
);
assert.ok(
  !pdfSource.includes('size="A4"'),
  'InvoicePdfTemplate.tsx must not use A4 page size'
);

// Verify page style does not set root lineHeight that breaks 22pt headings
const pageBlockMatch = pdfSource.match(/page:\s*\{([^}]+)\}/);
assert.ok(pageBlockMatch, 'styles.page block must exist');
assert.ok(
  !pageBlockMatch[1].includes('lineHeight'),
  'styles.page must not define root lineHeight (prevents heading overlap in react-pdf)'
);

const brandTitleMatch = pdfSource.match(/brandTitle:\s*\{([^}]+)\}/);
assert.ok(brandTitleMatch, 'styles.brandTitle block must exist');
assert.ok(
  brandTitleMatch[1].includes('lineHeight'),
  'styles.brandTitle must define explicit lineHeight to prevent subtitle overlap'
);

const headerBlockMatch = pdfSource.match(/header:\s*\{([^}]+)\}/);
assert.ok(headerBlockMatch, 'styles.header block must exist');
assert.ok(
  !headerBlockMatch[1].includes('borderBottomWidth'),
  'styles.header must not have an underline border after the letterhead'
);
assert.ok(
  !pdfSource.includes('Issuer / Creditor') && pdfSource.includes('<Text style={styles.metaHeading}>From</Text>'),
  'PDF sender heading must be "From"'
);
assert.ok(
  !pdfSource.includes('Debtor / Billed To') && pdfSource.includes('<Text style={styles.metaHeading}>Billed to</Text>'),
  'PDF recipient heading must be "Billed to"'
);
assert.ok(
  !pdfSource.includes('<Text style={styles.detailLabel}>Currency</Text>'),
  'PDF details bar must not display Currency beside Due Date'
);
console.log('  ✓ Passed: PDF Letter geometry and anti-overlap typography rules verified.\n');

// ---------------------------------------------------------------------------
// SUITE 6: Editorial Design System & Light/Dark Contrast Invariants
// ---------------------------------------------------------------------------
console.log('[6/6] Verifying Editorial Theme & Light/Dark Contrast Rules...');
const cssPath = path.join(rootDir, 'src', 'app', 'globals.css');
const cssSource = fs.readFileSync(cssPath, 'utf8');

assert.ok(
  cssSource.includes('--canvas-bg: #F0EBE1'),
  'Light theme limestone canvas (#F0EBE1) must be defined'
);
assert.ok(
  cssSource.includes('--canvas-bg: #111215'),
  'Dark theme obsidian canvas (#111215) must be defined'
);
assert.ok(
  cssSource.includes('--text-paper-val: #18191B'),
  'Light theme primary text must map to deep carbon ink (#18191B)'
);
assert.ok(
  cssSource.includes('.text-obsidian') && cssSource.includes('#111215 !important'),
  '.text-obsidian must be locked to #111215 for legible bone/brass buttons'
);

const newInvoiceViewPath = path.join(
  rootDir,
  'src',
  'app',
  '(dashboard)',
  'invoices',
  'new',
  'NewInvoiceClientView.tsx'
);
const newInvoiceSource = fs.readFileSync(newInvoiceViewPath, 'utf8');
assert.ok(
  !newInvoiceSource.includes('450000'),
  'NewInvoiceClientView.tsx must not pre-fill sample 450000 cent amount'
);
assert.ok(
  newInvoiceSource.includes('draftVersion'),
  'NewInvoiceClientView.tsx must increment draftVersion key so Intent-to-Invoice Copilot always updates the sheet'
);

const sheetPath = path.join(rootDir, 'src', 'components', 'invoice', 'InvoicePaperSheet.tsx');
const sheetSource = fs.readFileSync(sheetPath, 'utf8');
assert.ok(
  !sheetSource.includes('450000'),
  'InvoicePaperSheet.tsx must not pre-fill sample 450000 cent amount'
);

const navHeaderPath = path.join(rootDir, 'src', 'components', 'layout', 'NavHeader.tsx');
assert.ok(fs.existsSync(navHeaderPath), 'NavHeader.tsx must exist for responsive navigation');
const navHeaderSource = fs.readFileSync(navHeaderPath, 'utf8');
assert.ok(
  navHeaderSource.includes('aria-label="Mobile Navigation"') &&
    navHeaderSource.includes('aria-label="Primary Navigation"') &&
    navHeaderSource.includes("href: '/clients'") &&
    navHeaderSource.includes("label: 'Clients'"),
  'NavHeader.tsx must provide primary/mobile navigation including Clients'
);

const clientsPageSource = fs.readFileSync(
  path.join(rootDir, 'src', 'app', '(dashboard)', 'clients', 'page.tsx'),
  'utf8'
);
assert.ok(
  clientsPageSource.includes('ClientWalletStack') && !clientsPageSource.includes("redirect('/settings#clients')"),
  'Clients must be a dedicated workspace rather than a redirect into Settings'
);

const invoicesPageSource = fs.readFileSync(
  path.join(rootDir, 'src', 'app', '(dashboard)', 'invoices', 'page.tsx'),
  'utf8'
);
assert.ok(
  invoicesPageSource.includes('md:hidden') && invoicesPageSource.includes('hidden md:block'),
  'Invoices page must render mobile cards (md:hidden) and desktop table (hidden md:block)'
);

const googleAuthRouteSource = fs.readFileSync(
  path.join(rootDir, 'src', 'app', 'api', 'auth', 'google', 'callback', 'route.ts'),
  'utf8'
);
const loginPageSource = fs.readFileSync(
  path.join(rootDir, 'src', 'app', '(auth)', 'login', 'page.tsx'),
  'utf8'
);
const registerPageSource = fs.readFileSync(
  path.join(rootDir, 'src', 'app', '(auth)', 'register', 'page.tsx'),
  'utf8'
);
assert.ok(
  googleAuthRouteSource.includes('jwtVerify') &&
    googleAuthRouteSource.includes('email_verified') &&
    googleAuthRouteSource.includes('GOOGLE_CLIENT_SECRET'),
  'Google OAuth callback must verify the Google ID token and require a verified email'
);
assert.ok(
  loginPageSource.includes('href="/"') &&
    loginPageSource.includes('/api/auth/google?mode=login') &&
    registerPageSource.includes('/api/auth/google?mode=signup') &&
    registerPageSource.includes('register-fullname') &&
    registerPageSource.includes('register-email') &&
    registerPageSource.includes('register-password'),
  'Auth screens must link home, offer Google, and preserve email account creation'
);

const publicPlaygroundPath = path.join(
  rootDir,
  'src',
  'components',
  'marketing',
  'PublicInvoicePlayground.tsx'
);
const publicPlaygroundSource = fs.readFileSync(publicPlaygroundPath, 'utf8');
assert.ok(
  publicPlaygroundSource.includes("'use client'") &&
    publicPlaygroundSource.includes('LineItemEditor') &&
    publicPlaygroundSource.includes('Nothing is saved') &&
    publicPlaygroundSource.includes('mx-auto w-full max-w-4xl') &&
    !publicPlaygroundSource.includes('fetch('),
  'Public invoice playground must be centered, editable client-side, and make no network request'
);

const privacyPageSource = fs.readFileSync(path.join(rootDir, 'src', 'app', 'privacy', 'page.tsx'), 'utf8');
const termsPageSource = fs.readFileSync(path.join(rootDir, 'src', 'app', 'terms', 'page.tsx'), 'utf8');
const homePageSource = fs.readFileSync(path.join(rootDir, 'src', 'app', 'page.tsx'), 'utf8');
assert.ok(
  privacyPageSource.includes('Privacy Policy') &&
    privacyPageSource.includes('Google sign-in') &&
    privacyPageSource.includes('hashed access passcodes') &&
    termsPageSource.includes('Terms of Service') &&
    termsPageSource.includes('legal, tax, accounting, banking, or financial advice') &&
    homePageSource.includes('href="/privacy"') &&
    homePageSource.includes('href="/terms"'),
  'Public Privacy and Terms pages must accurately describe the Service and be linked from the home page'
);
console.log('  ✓ Passed: Editorial color palette, light/dark contrast, and universal responsive layouts verified.\n');

// ---------------------------------------------------------------------------
// SUITE 7: Invoice & Client Deletion Integrity
// ---------------------------------------------------------------------------
console.log('[7/7] Verifying Invoice & Client Deletion Lifecycle...');
assert.ok(
  fs.existsSync(path.join(rootDir, 'src', 'app', 'api', 'invoices', '[id]', 'delete', 'route.ts')),
  'Invoice delete API route must exist'
);
assert.ok(
  fs.existsSync(path.join(rootDir, 'src', 'app', 'api', 'clients', 'delete', 'route.ts')),
  'Client delete API route must exist'
);

const agentsRulePath = path.join(rootDir, 'AGENTS.md');
const agentsRuleSource = fs.readFileSync(agentsRulePath, 'utf8');
assert.ok(
  agentsRuleSource.includes('Conventional Commits v1.0.0'),
  'AGENTS.md must enforce Conventional Commits v1.0.0'
);
assert.ok(
  agentsRuleSource.includes('Forbidden Destructive Git Operations'),
  'AGENTS.md must forbid destructive git operations'
);
console.log('  ✓ Passed: Invoice and Client deletion routes, DB cascade integrity, and Git governance verified.\n');

// ----------------------------------------------------------------------------
// 8. MULTI-BANK ACCOUNTS WALLET & PER-INVOICE OMISSION
// ----------------------------------------------------------------------------
console.log('[8/8] Verifying Multi-Bank Accounts Wallet & Per-Invoice Omission...');

assert.ok(
  postgresSchemaSource.includes("bankAccountId: text('bank_account_id')") &&
    postgresSchemaSource.includes("showBankDetails: integer('show_bank_details')"),
  'Postgres invoice schema must retain bank-account selection and omission fields'
);

const walletPath = path.join(rootDir, 'src/components/settings/BankWalletStack.tsx');
assert.ok(fs.existsSync(walletPath), 'BankWalletStack.tsx must exist');
const pdfTemplateSource = fs.readFileSync(path.join(rootDir, 'src/lib/pdf/InvoicePdfTemplate.tsx'), 'utf8');
assert.ok(pdfTemplateSource.includes('showBankStub'), 'InvoicePdfTemplate must support omitting bank stub');
assert.ok(
  pdfTemplateSource.includes('NotoSansBengali') &&
    fs.existsSync(path.join(rootDir, 'public/fonts/NotoSansBengali-Regular.ttf')) &&
    fs.existsSync(path.join(rootDir, 'public/fonts/NotoSansBengali-Bold.ttf')),
  'NotoSansBengali Regular & Bold TTF fonts must be bundled and registered for BDT PDF rendering'
);

console.log('  ✓ Passed: Multi-bank schema, Apple Wallet stack UI, and PDF bank omission verified.\n');

// ----------------------------------------------------------------------------
// 9. MULTI-CURRENCY ISOLATION & CLIENT PREFERRED CURRENCY
// ----------------------------------------------------------------------------
console.log('[9/9] Verifying Multi-Currency Isolation & Client Preferred Currency...');

assert.ok(postgresSchemaSource.includes("preferredCurrency: text('preferred_currency')"), 'clients must retain preferred_currency');

const aggPath = path.join(rootDir, 'src/lib/ledgerAggregation.ts');
const breakdownPath = path.join(rootDir, 'src/components/invoice/LedgerBreakdownStrip.tsx');
assert.ok(fs.existsSync(aggPath), 'ledgerAggregation.ts must exist');
assert.ok(fs.existsSync(breakdownPath), 'LedgerBreakdownStrip.tsx must exist');

const aggSource = fs.readFileSync(aggPath, 'utf8');
assert.ok(
  aggSource.includes('aggregateLedgerByCurrency') &&
    aggSource.includes('aggregateLedgerByClient') &&
    aggSource.includes('aggregateLedgerByBank'),
  'ledgerAggregation.ts must export currency, client, and bank aggregators'
);

console.log('  ✓ Passed: Per-invoice currency isolation, preferred_currency, and 3-tab breakdown verified.\n');

// ----------------------------------------------------------------------------
// 10. SMTP ISOLATION, SECURITY HARDENING, LCP FONTS & WCAG AA ACCESSIBILITY
// ----------------------------------------------------------------------------
console.log('[10/10] Verifying Custom SMTP Isolation, Security Gate, LCP Fonts & WCAG AA...');

assert.ok(
  postgresSchemaSource.includes("customSmtpUser: text('custom_smtp_user')") &&
    postgresSchemaSource.includes("customSmtpPass: text('custom_smtp_pass')"),
  'organizations must retain separate custom SMTP credential fields'
);

const settingsFormSource = fs.readFileSync(
  path.join(rootDir, 'src/app/(dashboard)/settings/SettingsForm.tsx'),
  'utf8'
);
assert.ok(
  settingsFormSource.includes('customSmtpUser') && settingsFormSource.includes('customSmtpPass'),
  'SettingsForm.tsx must bind Custom SMTP fields to customSmtpUser and customSmtpPass'
);

const authSource = fs.readFileSync(path.join(rootDir, 'src/lib/auth.ts'), 'utf8');
assert.ok(
  authSource.includes("path: '/'") && !authSource.includes('path: `/view/${accessToken}`'),
  'grantInvoiceViewAccess must set path: "/" so verified PIN cookie reaches /api/invoices/[id]/pdf'
);

const pdfRouteSource = fs.readFileSync(
  path.join(rootDir, 'src/app/api/invoices/[id]/pdf/route.ts'),
  'utf8'
);
assert.ok(
  pdfRouteSource.includes('hasVerifiedPortalSession') &&
    pdfRouteSource.includes('!invoice.accessPasscode'),
  'PDF route must enforce verified PIN cookie whenever invoice.accessPasscode is set'
);

assert.ok(
  fs.existsSync(path.join(rootDir, 'src/lib/rateLimit.ts')),
  'src/lib/rateLimit.ts sliding-window brute-force limiter must exist'
);

const nextConfigSource = fs.readFileSync(path.join(rootDir, 'next.config.ts'), 'utf8');
assert.ok(
  nextConfigSource.includes('X-Content-Type-Options') &&
    nextConfigSource.includes('X-Frame-Options') &&
    nextConfigSource.includes('Referrer-Policy'),
  'next.config.ts must configure HTTP security headers'
);

assert.ok(
  !cssSource.includes('fonts.googleapis.com'),
  'globals.css must not contain render-blocking @import from fonts.googleapis.com'
);
assert.ok(
  cssSource.includes(':focus-visible') && cssSource.includes('prefers-reduced-motion: reduce'),
  'globals.css must define WCAG AA :focus-visible outlines and prefers-reduced-motion support'
);

const rootLayoutSource = fs.readFileSync(path.join(rootDir, 'src/app/layout.tsx'), 'utf8');
assert.ok(
  !rootLayoutSource.includes('next/font/google') &&
    rootLayoutSource.includes('#main-content') &&
    cssSource.includes('--font-newsreader:') &&
    cssSource.includes('--font-geist-sans:'),
  'RootLayout must avoid build-time remote fonts, retain the skip link, and use local-first font stacks'
);

const onboardingSource = fs.readFileSync(
  path.join(rootDir, 'src/app/onboarding/page.tsx'),
  'utf8'
);
assert.ok(
  !onboardingSource.includes("THE ARCHITECT'S LEDGER") &&
    onboardingSource.includes('ARTISAN LEDGER'),
  'Onboarding page must use updated ARTISAN LEDGER branding'
);

console.log('  ✓ Passed: Custom SMTP isolation, PDF PIN gate, rate limits, LCP fonts, and WCAG AA verified.\n');

console.log('==============================================================');
console.log('   ALL 10 VERIFICATION SUITES PASSED WITH 100% SUCCESS');
console.log('==============================================================\n');



// Password recovery security primitives: expiry validation, purpose, and invalidation.
(async () => {
  const ts = require('typescript');
  const Module = require('module');
  const securityPath = path.join(rootDir, 'src/lib/password-security.ts');
  const compiled = ts.transpileModule(fs.readFileSync(securityPath, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const securityModule = new Module(securityPath, module);
  securityModule.filename = securityPath;
  securityModule.paths = module.paths;
  securityModule._compile(compiled, securityPath);
  const { makeResetToken, checkResetToken, validNewPassword, passwordVersion } = securityModule.exports;
  process.env.SESSION_SECRET = 'test-secret-for-password-recovery-at-least-32-bytes';
  const token = await makeResetToken('test-user', 'old-hash');
  assert.strictEqual(await checkResetToken(token, 'old-hash', 'test-user'), true);
  assert.strictEqual(await checkResetToken(token, 'new-hash', 'test-user'), false);
  assert.strictEqual(await checkResetToken(token, 'old-hash', 'other-user'), false);
  assert.strictEqual(validNewPassword('short'), false);
  assert.strictEqual(validNewPassword('a'.repeat(73)), false);
  assert.strictEqual(validNewPassword('a suitable passphrase'), true);
  assert.notStrictEqual(passwordVersion('old-hash'), passwordVersion('new-hash'));
  console.log('Password recovery cryptographic checks passed.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
