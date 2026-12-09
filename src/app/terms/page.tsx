import type { Metadata } from 'next';
import { LegalPageFrame } from '@/components/marketing/LegalPageFrame';

export const metadata: Metadata = {
  title: 'Terms of Service | Artisan Ledger',
  description: 'Terms governing use of Artisan Ledger at artledger.link.',
};

export default function TermsPage() {
  return (
    <LegalPageFrame title="Terms of Service" updated="December 9, 2026">
      <p>These Terms of Service (&ldquo;Terms&rdquo;) govern your use of Artisan Ledger at <strong>artledger.link</strong> and related services (the &ldquo;Service&rdquo;). By creating an account or using the Service, you agree to these Terms.</p>

      <section>
        <h2>1. The Service</h2>
        <p>Artisan Ledger provides tools for creating, organizing, delivering, and viewing invoices. The Service helps you prepare your records; it does not provide legal, tax, accounting, banking, or financial advice. You are responsible for determining whether your invoices, payment terms, tax treatment, and business practices comply with the laws that apply to you and your clients.</p>
      </section>

      <section>
        <h2>2. Accounts and access</h2>
        <p>You must provide accurate account information and keep your credentials secure. You may sign in with email and password or, when configured, a verified Google account. You are responsible for activity performed through your account and for promptly notifying the service operator of suspected unauthorized use.</p>
      </section>

      <section>
        <h2>3. Your content and responsibilities</h2>
        <p>You retain responsibility for all business, client, invoice, payment, and communication information you add to the Service (&ldquo;Your Content&rdquo;). You represent that you have the rights and permissions needed to use, store, and send Your Content through the Service.</p>
        <p>You must not use the Service to break the law, infringe rights, distribute harmful content, misrepresent invoices or payment instructions, interfere with the Service, attempt unauthorized access, or transmit malware.</p>
      </section>

      <section>
        <h2>4. Invoice delivery and recipient access</h2>
        <p>When you send an invoice, you control the content, recipients, and delivery settings. Secure invoice links and passcodes reduce unintended access but do not replace your responsibility to verify recipients and protect sensitive payment information. Delivery depends on the configured email provider and recipient systems; we do not guarantee receipt, availability, or payment of any invoice.</p>
      </section>

      <section>
        <h2>5. Availability and changes</h2>
        <p>We may modify, maintain, suspend, or discontinue parts of the Service as needed for operations, security, or improvement. We will use reasonable efforts to avoid unnecessary disruption, but the Service is provided on an &ldquo;as available&rdquo; basis.</p>
      </section>

      <section>
        <h2>6. Intellectual property</h2>
        <p>The Service, its design, and its software are protected by applicable intellectual-property laws. Subject to these Terms, you receive a limited, non-exclusive, non-transferable right to use the Service for its intended business-invoicing purpose. These Terms do not transfer ownership of the Service to you.</p>
      </section>

      <section>
        <h2>7. Disclaimers and limitation of liability</h2>
        <p>To the maximum extent permitted by law, the Service is provided without warranties of any kind, whether express, implied, or statutory. We do not warrant that the Service will be uninterrupted, error-free, or suitable for every legal, tax, accounting, or payment need. To the maximum extent permitted by law, Artisan Ledger will not be liable for indirect, incidental, special, consequential, exemplary, or punitive damages, or for lost profits, revenue, data, goodwill, or business opportunity arising from use of the Service.</p>
      </section>

      <section>
        <h2>8. Termination</h2>
        <p>You may stop using the Service at any time. We may suspend or terminate access when we reasonably believe there is a security risk, unlawful activity, a material breach of these Terms, or a need to protect the Service or other users.</p>
      </section>

      <section>
        <h2>9. Changes to these Terms</h2>
        <p>We may update these Terms from time to time. Continued use after an updated effective date means you accept the updated Terms, to the extent permitted by law.</p>
      </section>

      <section>
        <h2>10. Contact</h2>
        <p>For questions about these Terms, contact the Artisan Ledger service operator through the support details provided with your account or service communications.</p>
      </section>
    </LegalPageFrame>
  );
}
