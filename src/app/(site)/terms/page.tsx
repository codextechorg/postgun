import { LegalPage, legalMetadata } from "@/components/legal-page";

export const metadata = legalMetadata(
  "Terms of service",
  "The terms for using the hosted Postgun service: your account, acceptable use of your Mailgun sending, plans and payment, your data, and liability.",
  "/terms",
);

// DRAFT: have a lawyer review these terms before relying on them.
export default function Terms() {
  return (
    <LegalPage title="Terms of service" updated="December 2026">
      <p>These terms cover your use of the hosted Postgun service at postgun.codextech.org, run by Codex Tech. The Postgun source code is separately licensed under the AGPL-3.0, and self-hosting it is not covered by these terms.</p>
      <h2>Your account</h2>
      <p>You are responsible for your account, your Mailgun credentials and everything sent through them. Keep your password private.</p>
      <h2>Acceptable use</h2>
      <p>Postgun sends email through your own Mailgun account, so Mailgun&apos;s acceptable use policy also applies. You agree to:</p>
      <ul>
        <li>send only to people who have agreed to hear from you, or with whom you have a legitimate relationship;</li>
        <li>comply with anti-spam and privacy laws that apply to you and your recipients (such as CAN-SPAM and GDPR);</li>
        <li>keep the unsubscribe link in your emails and honour every opt-out;</li>
        <li>not send phishing, malware, scams or illegal content.</li>
      </ul>
      <p>We may suspend or close accounts that break these rules, generate spam complaints, or put our service at risk, with or without notice.</p>
      <h2>Plans and payment</h2>
      <p>The Free plan is limited to a monthly number of emails. Pro is billed monthly through PayPal until you cancel, or bought once as a lifetime plan. Cancelling keeps Pro until the end of the period you paid for. &quot;Lifetime&quot; means for as long as the hosted service operates. Prices and limits can change for new purchases.</p>
      <h2>Your data</h2>
      <p>You own your lists and content. You are the sender and responsible for having the right to email your recipients. See the privacy policy for how we handle data.</p>
      <h2>No warranty and liability</h2>
      <p>The service is provided &quot;as is&quot;. Email delivery depends on Mailgun and on recipients&apos; mail providers, which we don&apos;t control. To the extent the law allows, our total liability is limited to the amount you paid us in the 12 months before the claim.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: contact Codex Tech through <a href="https://www.codextech.org" className="font-semibold text-brand-600 underline">codextech.org</a>.</p>
    </LegalPage>
  );
}
