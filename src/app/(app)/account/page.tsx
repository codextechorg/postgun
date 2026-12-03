import { requireUser } from "@/lib/auth";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { signOutEverywhere } from "./actions";
import { EmailForm, NameForm, PasswordForm } from "./forms";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Account" description="Your profile, sign-in details and sessions." />
      <div className="grid max-w-3xl gap-6">
        <Card className="p-4 sm:p-6">
          <SectionTitle>Profile</SectionTitle>
          <NameForm name={user.name} />
        </Card>
        <Card className="p-4 sm:p-6">
          <SectionTitle>Email</SectionTitle>
          <EmailForm email={user.email} />
        </Card>
        <Card className="p-4 sm:p-6">
          <SectionTitle>Password</SectionTitle>
          <PasswordForm />
        </Card>
        <Card className="p-4 sm:p-6">
          <SectionTitle>Sessions</SectionTitle>
          <p className="mb-4 text-sm text-muted">
            Signs you out on every device and browser, including this one. Use it if you signed in somewhere you no longer trust.
          </p>
          <form action={signOutEverywhere}>
            <ConfirmButton variant="secondary" message="Sign out on all devices, including this one?">
              Sign out everywhere
            </ConfirmButton>
          </form>
        </Card>
      </div>
    </>
  );
}
