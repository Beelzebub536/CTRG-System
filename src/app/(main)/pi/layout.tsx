"use client";

import {
  FileText,
  LayoutDashboard,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/pi/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pi/proposals", label: "Proposals", icon: FileText },
  { href: "/pi/proposals/new", label: "New Proposal", icon: Upload },
];

export default function PILayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/pi/dashboard") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-[calc(100vh-73px)] bg-[#f7f8fa] dark:bg-background">
      <nav className="border-b bg-[#183f78] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-3 sm:px-6 lg:px-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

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

      <main>{children}</main>
    </div>
  );
}