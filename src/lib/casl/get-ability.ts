// src/lib/casl/get-ability.ts
import { getServerSession } from "@/lib/get-session"
import { defineAbilitiesFor } from "./abilityFactory"

export async function getAbility() {
  const session = await getServerSession()

  if (!session) return null

  return defineAbilitiesFor({
    id: session.user.id,
    roles: session.user.roles,
  })
}