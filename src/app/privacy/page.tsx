import type { Metadata } from 'next';
import { LegalPageFrame } from '@/components/marketing/LegalPageFrame';

export const metadata: Metadata = {
  title: 'Privacy Policy | Artisan Ledger',
  description: 'How Artisan Ledger handles account, invoice, client, and delivery information.',
};

export default function PrivacyPage() {
  return (
    <LegalPageFrame title="Privacy Policy" updated="December 9, 2026">
      <p>
        This Privacy Policy explains how Artisan Ledger (&ldquo;Artisan Ledger,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) handles information when you use <strong>artledger.link</strong> and its invoicing services (the &ldquo;Service&rdquo;).
      </p>

      <section>
        <h2>1. Information we handle</h2>
        <p>We handle information needed to provide the Service, including:</p>
        <ul>
          <li><strong>Account information:</strong> your name, email address, and password hash when you register with email and password.</li>
          <li><strong>Google sign-in information:</strong> your verified Google email address and available profile name when you choose to continue with Google. We do not receive your Google password.</li>
          <li><strong>Workspace information:</strong> business name, contact details, tax identifiers, invoice defaults, branding, and payment instructions that you choose to add.</li>
          <li><strong>Client and invoice information:</strong> client contacts, invoice line items, amounts, dates, notes, terms, payment details, and invoice status.</li>
          <li><strong>Delivery information:</strong> email recipients, delivery settings, secure invoice links, and hashed access passcodes used to protect recipient invoice views.</li>
          <li><strong>Session information:</strong> security cookies that keep you signed in and, where applicable, confirm access to a protected invoice view.</li>
        </ul>
      </section>

      <section>
        <h2>2. How we use information</h2>
        <p>We use information to create and secure accounts, operate your workspace, calculate and generate invoices, provide protected recipient access, deliver invoices when you ask us to, respond to support or security issues, and maintain the reliability of the Service.</p>
      </section>

      <section>
        <h2>3. When information is shared</h2>
        <p>We do not sell personal information. Information is shared only as needed to operate the Service or at your direction:</p>
        <ul>
          <li><strong>Google:</strong> if you choose Google sign-in, Google authenticates you and returns the identity information needed to establish your session.</li>
          <li><strong>Email delivery providers:</strong> if you send an invoice, the configured provider—such as Resend, Gmail SMTP, or a custom SMTP service—processes the recipient and message data required to deliver it.</li>
          <li><strong>Invoice recipients:</strong> recipients who receive a secure invoice link and access code can view the invoice information you choose to send them.</li>
          <li><strong>Service providers:</strong> hosting and infrastructure providers may process information solely to run, secure, and support the Service.</li>
          <li><strong>Legal or safety reasons:</strong> we may disclose information when required by law or when reasonably necessary to protect people, rights, or the Service.</li>
        </ul>
      </section>

      <section>
        <h2>4. Security</h2>
        <p>We use measures designed to protect information, including encrypted transport where available, server-side sessions, hashed passwords, hashed invoice-view passcodes, access tokens, and scoped account access. No system can guarantee absolute security. Keep your credentials, payment instructions, and recipient information accurate and confidential.</p>
      </section>

      <section>
        <h2>5. Retention and your choices</h2>
        <p>We retain account and workspace information while it is needed to provide the Service, satisfy legal obligations, resolve disputes, or enforce agreements. You control much of the information in your workspace, including client and invoice records. Depending on where you live, you may have rights to request access, correction, deletion, or a copy of personal information, subject to applicable law and legitimate recordkeeping obligations.</p>
      </section>

      <section>
        <h2>6. International use and changes</h2>
        <p>The Service may be accessed from different locations. By using it, you understand that information may be processed where the Service and its providers operate. We may update this Policy as the Service or applicable law changes; the effective date above will be updated when we do.</p>
      </section>

      <section>
        <h2>7. Contact</h2>
        <p>For privacy questions or requests, contact the Artisan Ledger service operator through the support details provided with your account or service communications.</p>
      </section>
    </LegalPageFrame>
  );
}
