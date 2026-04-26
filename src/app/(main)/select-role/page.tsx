"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Role = "PI" | "REVIEWER" | "SRC_CHAIR";

export default function SelectRolePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");

  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRoles() {
      try {
        const res = await fetch("/api/me");

        if (!res.ok) {
          router.push("/sign-in");
          return;
        }

        const data = await res.json();

        const userRoles: Role[] = data.roles;

        if (!userRoles || userRoles.length === 0) {
          router.push("/unauthorized");
          return;
        }

        // ✅ If only one role → skip selection
        if (userRoles.length === 1) {
          // setLoading(false);
          handleRoleSelect(userRoles[0]);
          return;
        }

        setRoles(userRoles);
      } catch (err) {
        router.push("/sign-in");
      } finally {
        setLoading(false);
      }
    }

    fetchRoles();
  }, [router]);

  // function handleRoleSelect(role: Role) {
  //   // ✅ Store active role in cookie
  //   document.cookie = `activeRole=${role}; path=/; SameSite=Lax`;

  //   const safeRedirect = redirect && redirect.startsWith("/") && redirect !== "/" ? redirect : null;

  //   if (safeRedirect) {
  //     router.push(safeRedirect);
  //     return;
  //   }

  //   // ✅ Redirect based on role
  //   switch (role) {
  //     case "SRC_CHAIR":
  //       router.push("/admin/dashboard");
  //       break;
  //     case "REVIEWER":
  //       router.push("/reviewer/dashboard");
  //       break;
  //     case "PI":
  //       router.push("/pi/dashboard");
  //       break;
  //     default:
  //       router.push("/unauthorized");
  //   }
  // }
  function handleRoleSelect(role: Role) {
    document.cookie = `activeRole=${role}; path=/; max-age=86400; SameSite=Lax`;

    const safeRedirect =
      redirect && redirect.startsWith("/") && redirect !== "/"
        ? redirect
        : null;

    if (safeRedirect) {
      window.location.href = safeRedirect;
      return;
    }

    switch (role) {
      case "SRC_CHAIR":
        window.location.href = "/admin/dashboard";
        break;
      case "REVIEWER":
        window.location.href = "/reviewer/dashboard";
        break;
      case "PI":
        window.location.href = "/pi/dashboard";
        break;
      default:
        window.location.href = "/unauthorized";
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading roles...</p>
      </div>
    );
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Select Role</CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {roles.map((role) => (
            <Button
              key={role}
              className="w-full"
              variant="outline"
              onClick={() => handleRoleSelect(role)}
            >
              Continue as {formatRole(role)}
            </Button>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}

function formatRole(role: string) {
  switch (role) {
    case "SRC_CHAIR":
      return "SRC Chair";
    case "REVIEWER":
      return "Reviewer";
    case "PI":
      return "Principal Investigator";
    default:
      return role;
  }
}
