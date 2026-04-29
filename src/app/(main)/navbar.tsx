import { ModeToggle } from "@/components/mode-toggle";
import { UserDropdown } from "@/components/user-dropdown";
import { getServerSession } from "@/lib/get-session";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

function getRoleHome(roles: string[]) {
  if (roles.includes("SRC_CHAIR")) return "/admin/dashboard";
  if (roles.includes("PI")) return "/pi/dashboard";
  if (roles.includes("REVIEWER")) return "/reviewer/dashboard";
  return "/dashboard";
}

export async function Navbar() {
  const session = await getServerSession();
  const user = session?.user;

  if (!user) return null;

  const homeHref = getRoleHome(user.roles);

  return (
    <header className="dark:bg-background/95 dark:supports-[backdrop-filter]:bg-background/80 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href={homeHref} className="flex min-w-0 items-center gap-3">
          <Image
            src="/nsu-logo.png"
            alt="North South University logo"
            width={40}
            height={40}
            className="h-10 w-auto"
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#061742] dark:text-white">
              NSU CTRG Grant Management
            </div>
            <div className="text-muted-foreground truncate text-xs">
              Two-stage research grant review system
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {user.roles.length > 1 && (
            <Link href={"/select-role"}>
              <Button type="button" variant="default" className="w-full gap-2">
                Switch Role
              </Button>
            </Link>
          )}
          <ModeToggle />
          <UserDropdown
            user={{
              name: user.name,
              email: user.email,
              image: user.image,
              roles: user.roles,
            }}
          />
        </div>
      </div>
    </header>
  );
}
