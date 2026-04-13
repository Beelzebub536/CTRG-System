import { Suspense } from "react";
import { AcceptInviteContent } from "./accept-invite-content";

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4">
          <p className="text-muted-foreground text-sm">Loading…</p>
        </main>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
