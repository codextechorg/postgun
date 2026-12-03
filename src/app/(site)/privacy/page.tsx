import { LegalPage, legalMetadata } from "@/components/legal-page";

export const metadata = legalMetadata(
  "Privacy policy",
  "What the hosted Postgun service stores and why: your account, encrypted Mailgun keys, lists and campaigns, who can see them, and how to delete your data.",
  "/privacy",
);

// DRAFT: have a lawyer review this policy before relying on it.
export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="December 2026">
      <p>This explains what the hosted Postgun service at postgun.codextech.org, run by Codex Tech, stores and why.</p>
      <h2>What we store</h2>
      <ul>
        <li><strong>Account:</strong> your name, email address and a bcrypt hash of your password.</li>
        <li><strong>Mailgun connections:</strong> your domain and region, and your API key encrypted at rest. We use the key only to send your campaigns and sync suppressions.</li>
        <li><strong>Your content:</strong> recipient lists, email designs, attachments and per-campaign send results.</li>
        <li><strong>Usage and billing:</strong> how many emails you send each month, your plan, and PayPal subscription and payment references. We never see your card or PayPal login.</li>
      </ul>
      <h2>Who can see it</h2>
      <p>Service administrators can see account details, plan, usage and campaign metadata (names, subjects, counts and errors) to run the service and stop abuse. The admin tools don&apos;t show your Mailgun key, recipient lists or email bodies.</p>
      <h2>Who we share it with</h2>
      <p>Mailgun receives the emails you send and the recipient data needed to send them, through your own account. PayPal processes payments. We don&apos;t sell your data.</p>
      <h2>Your recipients</h2>
      <p>You are the controller of your recipients&apos; data, and we process it on your behalf to send your emails. Every email includes an unsubscribe link, and unsubscribed addresses are suppressed.</p>
      <h2>Cookies</h2>
      <p>We use one essential cookie to keep you signed in. No tracking or advertising cookies.</p>
      <h2>Deleting your data</h2>
      <p>You can delete lists, campaigns and connections in the app. To delete your whole account, contact us through <a href="https://www.codextech.org" className="font-semibold text-brand-600 underline">codextech.org</a>.</p>
    </LegalPage>
  );
}
