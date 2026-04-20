import { ExtendedUser, getServerSession } from "@/lib/get-session";
import { redirect } from "next/navigation";
import { ReactNode } from "react";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  const user = session?.user as ExtendedUser;
  if (user) redirect("/dashboard");
  return children;
}
