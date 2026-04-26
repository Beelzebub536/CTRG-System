"use client";

import { authClient } from "@/lib/auth-client";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOutIcon, ShieldIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type UserDropdownProps = {
  user: {
    name?: string | null;
    email: string;
    image?: string | null;
    roles: string[];
  };
};

function getRoleHome(roles: string[]) {
  if (roles.includes("SRC_CHAIR")) return "/admin/dashboard";
  if (roles.includes("PI")) return "/pi/dashboard";
  if (roles.includes("REVIEWER")) return "/reviewer/dashboard";
  return "/dashboard";
}

export function UserDropdown({ user }: UserDropdownProps) {
  const displayName = user.name?.trim() || user.email;
  const showAdmin = user.roles.includes("SRC_CHAIR");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="max-w-[240px] gap-2">
          <UserAvatar
            name={displayName}
            image={user.image}
            className="size-6"
          />
          <span className="truncate">{displayName}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="space-y-1">
          <div className="truncate font-medium">{displayName}</div>
          <div className="text-muted-foreground truncate text-xs font-normal">
            {user.email}
          </div>
          <div className="text-muted-foreground text-xs">
            {user.roles.join(" • ")}
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href={getRoleHome(user.roles)}>
            <UserIcon className="size-4" />
            <span>Go to dashboard</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserIcon className="size-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>

        {/* {showAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin/dashboard">
              <ShieldIcon className="size-4" />
              <span>SRC Chair panel</span>
            </Link>
          </DropdownMenuItem>
        )} */}

        <DropdownMenuSeparator />
        <SignOutItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SignOutItem() {
  const router = useRouter();

  async function handleSignOut() {
    const { error } = await authClient.signOut();

    if (error) {
      toast.error(error.message || "Failed to sign out");
      return;
    }

    document.cookie =
      "activeRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";

    toast.success("Signed out");
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <DropdownMenuItem onClick={handleSignOut}>
      <LogOutIcon className="size-4" />
      <span>Sign out</span>
    </DropdownMenuItem>
  );
}