"use client";

import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

type InviteInfo = {
  email: string;
  role: string;
  expiresAt: string;
  expired: boolean;
  cycleTitle?: string;
};

export function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/admin/invite-reviewer?token=${encodeURIComponent(token)}`,
        );
        const data = await res.json();
        if (!res.ok) {
          if (!cancelled) setLoadError(data.error ?? "Invalid invitation");
          return;
        }
        if (!cancelled) setInfo(data);
      } catch {
        if (!cancelled) setLoadError("Could not load invitation");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <p className="text-muted-foreground text-sm">Loading invitation…</p>
      </main>
    );
  }

  if (loadError || !info) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-red-600">
            Invalid or expired invitation
          </h1>
          <p className="text-muted-foreground">
            {loadError ?? "Try asking the SRC Chair for a new link."}
          </p>
          <Link href="/sign-in" className="text-sm underline">
            Go to sign in
          </Link>
        </div>
      </main>
    );
  }

  if (info.expired) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 text-center">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-amber-700">Invitation expired</h1>
          <p className="text-muted-foreground">
            Ask the SRC Chair to resend an invitation to {info.email}.
          </p>
          <Link href="/sign-in" className="text-sm underline">
            Go to sign in
          </Link>
        </div>
      </main>
    );
  }

  const roleLabel =
    info.role === "REVIEWER"
      ? "Reviewer"
      : info.role === "PI"
        ? "Principal Investigator"
        : info.role;

  const handleAccept = (action: "signup" | "signin") => {
    document.cookie = `invitationToken=${token}; path=/; max-age=${60 * 60 * 72}; SameSite=Lax`;
    const dest =
      action === "signup"
        ? `/sign-up?token=${encodeURIComponent(token)}`
        : "/sign-in";
    router.push(dest);
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">You have been invited</h1>
          <p className="text-muted-foreground text-sm">
            Grant cycle: <strong>{info.cycleTitle ?? "—"}</strong>
          </p>
          <p className="text-muted-foreground text-sm">
            Role: <strong>{roleLabel}</strong>
          </p>
          <p className="text-muted-foreground text-sm">
            You must use this email: <strong>{info.email}</strong>
          </p>
          <p className="text-muted-foreground text-xs">
            Expires: {new Date(info.expiresAt).toLocaleString()}
          </p>
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => handleAccept("signup")}
            className="bg-primary text-primary-foreground w-full rounded-md px-4 py-2.5 text-sm font-medium"
          >
            Create a new account
          </button>
          <button
            type="button"
            onClick={() => handleAccept("signin")}
            className="w-full rounded-md border px-4 py-2.5 text-sm font-medium"
          >
            Sign in to an existing account
          </button>
        </div>
      </div>
    </main>
  );
}
