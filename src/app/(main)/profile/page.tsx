import { getServerSession } from "@/lib/get-session";
import { ExtendedUser } from "@/lib/get-session";
import { redirect } from "next/navigation";
import { ProfileDetailsForm } from "./profile-details-form";
import { PasswordForm } from "./password-form";
import { EmailForm } from "./email-form";
import { LogoutEverywhereButton } from "./logout-everywhere-button";
import prisma from "@/lib/prisma";
import { AddPIRoleButton } from "./add-pi-role-button";

export default async function ProfilePage() {
  const session = await getServerSession();
  const user = session?.user as ExtendedUser;
  if (!user) redirect("/sign-in");

  // Fetch full user from DB for department
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { name: true, email: true, department: true, phone: true },
  });

  // const isReviewerWithoutPI = user.roles.includes("REVIEWER") && !user.roles.includes("PI");
  const roles = user.roles ?? [];
  const isReviewerWithoutPI = roles.includes("REVIEWER") && !roles.includes("PI");

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-10">
      <div>
        <h1 className="text-2xl font-bold text-[#061742] dark:text-white">
          Profile Settings
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Manage your account information. Changes to name and department will
          also reflect on future proposals.
        </p>
      </div>

      <ProfileDetailsForm
        initialName={dbUser?.name ?? ""}
        initialDepartment={dbUser?.department ?? ""}
        initialPhone={dbUser?.phone ?? ""}
      />

      <EmailForm currentEmail={dbUser?.email ?? ""} />

      <PasswordForm />

      {isReviewerWithoutPI && (
        <section className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-2 font-semibold">Add PI Role</h2>
          <p className="text-muted-foreground mb-3 text-sm">
            You were directly added as a reviewer. Click below to also register
            as a Principal Investigator so you can submit proposals.
          </p>
          <AddPIRoleButton />
        </section>
      )}

      <section className="bg-card rounded-xl border p-5 shadow-sm">
        <h2 className="mb-2 font-semibold">Sessions</h2>
        <LogoutEverywhereButton />
      </section>
    </main>
  );
}
