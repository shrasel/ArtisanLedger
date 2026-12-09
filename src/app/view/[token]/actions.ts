'use server';

import { getDb } from '@/db';
import { invoices } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { verifyPasscode } from '@/lib/utils';
import { grantInvoiceViewAccess } from '@/lib/auth';
import { checkRateLimit, recordRateLimitFailure, clearRateLimit } from '@/lib/rateLimit';

export async function verifyPinAndUnlock(token: string, pin: string) {
  try {
    const hdrs = await headers();
    const clientIp =
      hdrs.get('cf-connecting-ip') ||
      hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown';
    const rateKey = `pin:${token}:${clientIp}`;

    const limit = checkRateLimit(rateKey, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      const mins = Math.ceil(limit.retryAfterSeconds / 60);
      return {
        success: false,
        error: `Too many failed PIN attempts. Please wait ${mins} minute${mins === 1 ? '' : 's'} before trying again.`,
      };
    }

    const list = await getDb().select().from(invoices).where(eq(invoices.accessToken, token)).limit(1);
    const invoice = list[0];

    if (!invoice) {
      recordRateLimitFailure(rateKey);
      return { success: false, error: 'Invoice not found or expired token.' };
    }

    if (!invoice.accessPasscode) {
      // If no passcode was set (e.g. legacy/open link), grant access directly
      clearRateLimit(rateKey);
      await grantInvoiceViewAccess(token);
      return { success: true };
    }

    // Verify passcode against bcrypt hash (or direct string fallback if unhashed)
    let isMatch = false;
    if (invoice.accessPasscode.startsWith('$2')) {
      isMatch = await verifyPasscode(pin, invoice.accessPasscode);
    } else {
      isMatch = invoice.accessPasscode === pin;
    }

    if (!isMatch) {
      recordRateLimitFailure(rateKey);
      return { success: false, error: 'Incorrect passcode. Please check the PIN sent in your invoice notification.' };
    }

    // Passcode verified! Clear failure counter and grant access cookie
    clearRateLimit(rateKey);
    await grantInvoiceViewAccess(token);

    // Update lastViewedAt and change status to VIEWED if currently SENT
    const now = new Date().toISOString();
    const updatePayload: { lastViewedAt: string; status?: 'VIEWED' } = {
      lastViewedAt: now,
    };
    if (invoice.status === 'SENT') {
      updatePayload.status = 'VIEWED';
    }

    await getDb().update(invoices).set(updatePayload).where(eq(invoices.id, invoice.id));

    return { success: true };
  } catch (err: unknown) {
    console.error('Error verifying PIN:', err);
    return { success: false, error: 'An unexpected verification error occurred.' };
  }
}

