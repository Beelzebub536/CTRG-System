import { getAbility } from "@/lib/casl/get-ability";
import { forbidden } from "next/navigation";

export async function requireAdmin() {
  const ability = await getAbility();

  if (!ability?.can("manage", "all")) {
    forbidden();
  }

  return ability;
}