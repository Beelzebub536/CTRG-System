"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function AcceptInvitePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-red-600">
            Invalid Invitation
          </h1>
          <p className="text-muted-foreground">
            This invitation link is missing or malformed.
          </p>
          <Link href="/sign-in" className="text-sm underline">
            Go to sign in
          </Link>
        </div>
      </main>
    );
  }

  const handleAccept = (action: "signup" | "signin") => {
    // Set the cookie so better-auth's role-handler picks it up on sign-up/sign-in
    document.cookie = `invitationToken=${token}; path=/; max-age=${60 * 60 * 72}; SameSite=Lax`;
    router.push(action === "signup" ? "/sign-up" : "/sign-in");
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">You have been invited!</h1>
          <p className="text-muted-foreground text-sm">
            Create a new account or sign in to an existing account. Your role
            will be assigned automatically.
          </p>
        </div>
        <div className="space-y-3">
          <button
            onClick={() => handleAccept("signup")}
            className="bg-primary text-primary-foreground w-full rounded-md px-4 py-2.5 text-sm font-medium"
          >
            Create a new account
          </button>
          <button
            onClick={() => handleAccept("signin")}
            className="w-full rounded-md border px-4 py-2.5 text-sm font-medium"
          >
            Sign in to existing account
          </button>
        </div>
        <p className="text-muted-foreground text-xs">
          This invitation expires in 72 hours.
        </p>
      </div>
    </main>
  );
}

// "use client";

// import { useEffect } from "react";
// import { useRouter, useSearchParams } from "next/navigation";

// export default function AcceptInvitePage() {
//   const router = useRouter();
//   const params = useSearchParams();

//   useEffect(() => {
//     const token = params.get("token");

//     if (!token) {
//       router.push("/sign-in");
//       return;
//     }

//     const processInvite = async () => {
//       try {
//         // 1. Fetch the invite info
//         const res = await fetch(`/api/invite-info?token=${token}`);
//         if (res.ok) {
//           const data = await res.json();
//           // 2. Store the email so you can pre-fill the login/register form
//           localStorage.setItem("inviteEmail", data.email);
//         }

//         // 3. Store token in cookie
//         document.cookie = `invitationToken=${token}; path=/`;

//         // 4. Finally redirect
//         router.push("/sign-in");
//       } catch (error) {
//         console.error("Failed to process invite", error);
//         router.push("/sign-in");
//       }
//     };

//     processInvite();
//   }, [params, router]);

//   return <div className="p-6">Processing invitation...</div>;
// }
