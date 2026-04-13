import { AbilityBuilder, createMongoAbility } from "@casl/ability"
import { AppAbility } from "./ability"

import { applyChairRules } from "./rules/chair.rules"
import { applyReviewerRules } from "./rules/reviewer.rules"
import { applyPIRules } from "./rules/pi.rules"

export function defineAbilitiesFor(user: {
  id: string
  roles: string[]
}) {
  const builder = new AbilityBuilder<AppAbility>(createMongoAbility)

  const roles = user.roles ?? []

  if (roles.includes("SRC_CHAIR")) {
    applyChairRules(builder)
  }

  if (roles.includes("REVIEWER")) {
    applyReviewerRules(builder, user.id)
  }

  if (roles.includes("PI")) {
    applyPIRules(builder, user.id)
  }

  builder.cannot("delete", "User")

  return builder.build({
    detectSubjectType: (object: any) =>
      object?.type ?? object?.constructor?.name,
  })
}
// import { AbilityBuilder, createMongoAbility } from "@casl/ability"
// import { AppAbility } from "./ability"

// import { applyChairRules } from "./rules/chair.rules"
// import { applyReviewerRules } from "./rules/reviewer.rules"
// import { applyPIRules } from "./rules/pi.rules"

// export function defineAbilitiesFor(user: {
//   id: string
//   roles: string[]
// }) {

//   const builder = new AbilityBuilder<AppAbility>(createMongoAbility)

//   const roles = user.roles ?? []

//   if (roles.includes("SRC_CHAIR")) {
//     applyChairRules(builder)
//   }

//   if (roles.includes("REVIEWER")) {
//     applyReviewerRules(builder, user.id)
//   }

//   if (roles.includes("PI")) {
//     applyPIRules(builder, user.id)
//   }

//   builder.cannot("delete", "User")

//   return builder.build({
//     detectSubjectType: (object: any) =>
//       object?.type ?? object?.constructor?.name
//   })
// }