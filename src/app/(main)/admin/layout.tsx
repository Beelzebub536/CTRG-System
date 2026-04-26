"use client";

import {
  BarChart3,
  CalendarRange,
  LayoutDashboard,
  MailPlus,
  FileText,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  requiresActiveCycle?: boolean;
};

const navItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  {
    href: "/admin/proposals",
    label: "Proposals",
    icon: FileText,
    requiresActiveCycle: true,
  },
  {
    href: "/admin/proposals/new",
    label: "New Proposal (for PI)",
    icon: FileText,
    requiresActiveCycle: true,
  },
  {
    href: "/admin/reviewers",
    label: "Reviewers",
    icon: Users,
    requiresActiveCycle: true,
  },
  { href: "/admin/grant-cycles", label: "Grant Cycles", icon: CalendarRange },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  {
    href: "/admin/invite",
    label: "Invite",
    icon: MailPlus,
    requiresActiveCycle: true,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [hasActiveCycle, setHasActiveCycle] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => {
        const active = (d.cycles ?? []).some((c: any) => c.isActive);
        setHasActiveCycle(active);
      })
      .catch(() => setHasActiveCycle(false));
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Pages that require an active cycle — redirect to grant-cycles if accessed directly
  const cycleRequiredPaths = navItems
    .filter((i) => i.requiresActiveCycle)
    .map((i) => i.href);

  const isOnCycleRequiredPage = cycleRequiredPaths.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  return (
    <div className="dark:bg-background min-h-[calc(100vh-73px)] bg-[#f7f8fa]">
      <nav className="border-b bg-[#183f78] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-3 sm:px-6 lg:px-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            const hidden = item.requiresActiveCycle && hasActiveCycle === false;

            if (hidden) return null;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-white text-[#183f78] shadow-sm"
                    : "text-white/90 hover:bg-white/10 hover:text-white",
                ].join(" ")}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Redirect prompt if user navigates to a cycle-required page with no active cycle */}
      {hasActiveCycle === false && isOnCycleRequiredPage ? (
        <main className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 py-20 text-center">
          <CalendarRange className="size-16 text-amber-500" />
          <h1 className="text-2xl font-bold text-[#061742] dark:text-white">
            No Active Grant Cycle
          </h1>
          <p className="text-muted-foreground">
            This page is only available when there is an active grant cycle.
            Please create or activate a cycle first to access proposals,
            reviewers, and invitations.
          </p>
          <Link
            href="/admin/grant-cycles"
            className="inline-flex items-center gap-2 rounded-md bg-[#061742] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#0c2160]"
          >
            <CalendarRange className="size-4" />
            Go to Grant Cycles
          </Link>
        </main>
      ) : (
        <main>{children}</main>
      )}
    </div>
  );
}

// "use client";

// import {
//   BarChart3,
//   CalendarRange,
//   LayoutDashboard,
//   MailPlus,
//   FileText,
//   Users,
// } from "lucide-react";
// import Link from "next/link";
// import { usePathname } from "next/navigation";

// const navItems = [
//   { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
//   { href: "/admin/proposals", label: "Proposals", icon: FileText },
//   {
//     href: "/admin/proposals/new",
//     label: "New Proposal (for PI)",
//     icon: FileText,
//   },
//   { href: "/admin/reviewers", label: "Reviewers", icon: Users },
//   { href: "/admin/grant-cycles", label: "Grant Cycles", icon: CalendarRange },
//   { href: "/admin/reports", label: "Reports", icon: BarChart3 },
//   { href: "/admin/invite", label: "Invite", icon: MailPlus },
// ];

// export default function AdminLayout({
//   children,
// }: {
//   children: React.ReactNode;
// }) {
//   const pathname = usePathname();

//   const isActive = (href: string) => {
//     if (href === "/admin/dashboard") return pathname === href;
//     return pathname === href || pathname.startsWith(`${href}/`);
//   };

//   return (
//     <div className="dark:bg-background min-h-[calc(100vh-73px)] bg-[#f7f8fa]">
//       <nav className="border-b bg-[#183f78] text-white">
//         <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-3 sm:px-6 lg:px-8">
//           {navItems.map((item) => {
//             const Icon = item.icon;
//             const active = isActive(item.href);

//             return (
//               <Link
//                 key={item.href}
//                 href={item.href}
//                 className={[
//                   "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition",
//                   active
//                     ? "bg-white text-[#183f78] shadow-sm"
//                     : "text-white/90 hover:bg-white/10 hover:text-white",
//                 ].join(" ")}
//               >
//                 <Icon className="size-4" />
//                 <span>{item.label}</span>
//               </Link>
//             );
//           })}
//         </div>
//       </nav>

//       <main>{children}</main>
//     </div>
//   );
// }
