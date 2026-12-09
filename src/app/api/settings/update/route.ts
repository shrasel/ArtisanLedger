import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { organizations, clients } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.organization) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    await getDb()
      .update(organizations)
      .set({
        entityType: body.entityType === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'FIRM',
        companyName:
          body.companyName ||
          body.principalName ||
          session.organization.companyName,
        principalName: body.principalName || null,
        letterheadTitle: body.letterheadTitle ?? null,
        letterheadTagline: body.letterheadTagline ?? null,
        taxId: body.taxId || null,
        phone: body.phone || null,
        email: body.email || null,
        addressLine: body.addressLine || null,
        city: body.city || null,
        state: body.state || null,
        postalCode: body.postalCode || null,
        country: body.country || 'US',
        defaultCurrency: body.defaultCurrency || 'USD',
        defaultTerms: body.defaultTerms || 'NET_30',
        defaultCustomTermsDays:
          body.defaultCustomTermsDays !== undefined
            ? Math.max(0, parseInt(body.defaultCustomTermsDays, 10) || 0)
            : session.organization.defaultCustomTermsDays ?? 14,
        defaultClientId: body.defaultClientId || null,
        invoicePrefix: body.invoicePrefix || 'INV-',
        nextInvoiceNumber: parseInt(body.nextInvoiceNumber, 10) || 1001,
        defaultTaxRateBasisPoints: parseInt(body.defaultTaxRateBasisPoints, 10) || 0,
        bankName: body.bankName !== undefined ? body.bankName || null : session.organization.bankName,
        accountHolderName:
          body.accountHolderName !== undefined ? body.accountHolderName || null : session.organization.accountHolderName,
        routingNumber:
          body.routingNumber !== undefined ? body.routingNumber || null : session.organization.routingNumber,
        accountNumber:
          body.accountNumber !== undefined ? body.accountNumber || null : session.organization.accountNumber,
        swiftBic: body.swiftBic !== undefined ? body.swiftBic || null : session.organization.swiftBic,
        paymentNotes:
          body.paymentNotes !== undefined ? body.paymentNotes || null : session.organization.paymentNotes,
        remittanceStubLabel: body.remittanceStubLabel ?? null,
        resendApiKey: body.resendApiKey !== undefined ? body.resendApiKey || null : session.organization.resendApiKey,
        emailDeliveryProvider: body.emailDeliveryProvider || 'RESEND',
        smtpHost: body.smtpHost !== undefined ? body.smtpHost || null : session.organization.smtpHost,
        smtpPort:
          body.smtpPort !== undefined
            ? parseInt(body.smtpPort, 10) || 587
            : session.organization.smtpPort ?? 587,
        smtpSecure:
          body.smtpSecure !== undefined
            ? body.smtpSecure === true || body.smtpSecure === 1 || body.smtpSecure === '1'
              ? 1
              : 0
            : session.organization.smtpSecure ?? 0,
        customSmtpUser:
          body.customSmtpUser !== undefined
            ? body.customSmtpUser || null
            : session.organization.customSmtpUser,
        customSmtpPass:
          body.customSmtpPass !== undefined
            ? body.customSmtpPass || null
            : session.organization.customSmtpPass,
        smtpUser: body.smtpUser !== undefined ? body.smtpUser || null : session.organization.smtpUser,
        smtpPass: body.smtpPass !== undefined ? body.smtpPass || null : session.organization.smtpPass,
        emailFrom:
          body.emailFrom !== undefined
            ? body.emailFrom || "Artisan Ledger <onboarding@resend.dev>"
            : session.organization.emailFrom,
        testRecipientEmail:
          body.testRecipientEmail !== undefined
            ? body.testRecipientEmail || 'shahjahan.rasell@gmail.com'
            : session.organization.testRecipientEmail,
      })
      .where(eq(organizations.id, session.organization.id));

    if (body.defaultClientId !== undefined) {
      await getDb().update(clients).set({ isDefault: 0 }).where(eq(clients.orgId, session.organization.id));
      if (body.defaultClientId) {
        await getDb().update(clients).set({ isDefault: 1 }).where(eq(clients.id, body.defaultClientId));
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('Settings update error:', err);
    return NextResponse.json({ error: 'Failed to update organization settings' }, { status: 500 });
  }
}

