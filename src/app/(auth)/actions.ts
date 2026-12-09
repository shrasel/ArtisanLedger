'use server';

import { headers } from 'next/headers';
import { getDb } from '@/db';
import { users, organizations, bankAccounts } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { hashPassword, verifyPassword, createSession, destroySession, getSession } from '@/lib/auth';
import { checkRateLimit, recordRateLimitFailure, clearRateLimit } from '@/lib/rateLimit';
import { redirect } from 'next/navigation';
import { validNewPassword } from '@/lib/password-security';

export async function registerAction(formData: FormData) {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;
  const fullName = (formData.get('fullName') as string)?.trim();

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  if (!validNewPassword(password)) {
    return { error: 'Password must be at least 8 characters and no more than 72 UTF-8 bytes.' };
  }

  // Check if user already exists
  const existing = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    return { error: 'An account with this email address already exists.' };
  }

  const passwordHash = await hashPassword(password);
  const [newUser] = await getDb()
    .insert(users)
    .values({
      email,
      passwordHash,
      fullName: fullName || null,
    })
    .returning();

  await createSession(newUser.id);
  redirect('/onboarding');
}

export async function loginAction(formData: FormData) {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const hdrs = await headers();
  const clientIp =
    hdrs.get('cf-connecting-ip') ||
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const rateKey = `login:${email}:${clientIp}`;

  const limit = checkRateLimit(rateKey, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    const mins = Math.ceil(limit.retryAfterSeconds / 60);
    return {
      error: `Too many failed sign-in attempts. Please wait ${mins} minute${mins === 1 ? '' : 's'} and try again.`,
    };
  }

  const userList = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  const user = userList[0];

  if (!user) {
    recordRateLimitFailure(rateKey);
    return { error: 'Invalid email or password.' };
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    recordRateLimitFailure(rateKey);
    return { error: 'Invalid email or password.' };
  }

  clearRateLimit(rateKey);
  await createSession(user.id);

  // Check if organization exists
  const orgList = await getDb().select().from(organizations).where(eq(organizations.userId, user.id)).limit(1);
  if (!orgList[0]) {
    redirect('/onboarding');
  } else {
    redirect('/invoices');
  }
}

export async function logoutAction() {
  await destroySession();
  redirect('/login');
}

export async function saveOnboardingAction(data: {
  fullName: string;
  phone: string;
  companyName: string;
  taxId?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  defaultCurrency?: string;
  invoicePrefix?: string;
  defaultTerms?: string;
  bankName?: string;
  accountHolderName?: string;
  routingNumber?: string;
  accountNumber?: string;
  swiftBic?: string;
  paymentNotes?: string;
}) {
  const session = await getSession();
  if (!session) {
    return { error: 'Unauthorized session.' };
  }

  // Update user's name & phone if provided
  if (data.fullName) {
    await getDb().update(users).set({ fullName: data.fullName }).where(eq(users.id, session.user.id));
  }

  // Check if organization already exists
  const existingOrg = await getDb()
    .select()
    .from(organizations)
    .where(eq(organizations.userId, session.user.id))
    .limit(1);

  let activeOrgId = existingOrg[0]?.id;

  if (existingOrg[0]) {
    await getDb()
      .update(organizations)
      .set({
        companyName: data.companyName,
        taxId: data.taxId || null,
        phone: data.phone || null,
        addressLine: data.addressLine || null,
        city: data.city || null,
        state: data.state || null,
        postalCode: data.postalCode || null,
        country: data.country || 'US',
        defaultCurrency: data.defaultCurrency || 'USD',
        invoicePrefix: data.invoicePrefix || 'INV-',
        defaultTerms: data.defaultTerms || 'NET_30',
        bankName: data.bankName || null,
        accountHolderName: data.accountHolderName || data.companyName,
        routingNumber: data.routingNumber || null,
        accountNumber: data.accountNumber || null,
        swiftBic: data.swiftBic || null,
        paymentNotes: data.paymentNotes || null,
      })
      .where(eq(organizations.id, existingOrg[0].id));
  } else {
    const [createdOrg] = await getDb()
      .insert(organizations)
      .values({
        userId: session.user.id,
        companyName: data.companyName,
        taxId: data.taxId || null,
        phone: data.phone || null,
        addressLine: data.addressLine || null,
        city: data.city || null,
        state: data.state || null,
        postalCode: data.postalCode || null,
        country: data.country || 'US',
        defaultCurrency: data.defaultCurrency || 'USD',
        invoicePrefix: data.invoicePrefix || 'INV-',
        nextInvoiceNumber: 1001,
        defaultTerms: data.defaultTerms || 'NET_30',
        bankName: data.bankName || null,
        accountHolderName: data.accountHolderName || data.companyName,
        routingNumber: data.routingNumber || null,
        accountNumber: data.accountNumber || null,
        swiftBic: data.swiftBic || null,
        paymentNotes: data.paymentNotes || null,
      })
      .returning();
    activeOrgId = createdOrg?.id;
  }

  // Seed BankWalletStack primary card if bank info was provided during onboarding
  if (
    activeOrgId &&
    (data.bankName?.trim() || data.accountNumber?.trim() || data.routingNumber?.trim())
  ) {
    const existingBanks = await getDb()
      .select()
      .from(bankAccounts)
      .where(eq(bankAccounts.orgId, activeOrgId))
      .limit(1);

    if (existingBanks.length === 0) {
      await getDb().insert(bankAccounts).values({
        orgId: activeOrgId,
        label: data.bankName ? `${data.bankName.trim()} Primary` : 'Primary Wire Account',
        bankName: data.bankName?.trim() || null,
        accountHolderName: (data.accountHolderName || data.companyName)?.trim() || null,
        routingNumber: data.routingNumber?.trim() || null,
        accountNumber: data.accountNumber?.trim() || null,
        swiftBic: data.swiftBic?.trim() || null,
        paymentNotes: data.paymentNotes?.trim() || null,
        isDefault: 1,
      });
    }
  }

  return { success: true };
}

