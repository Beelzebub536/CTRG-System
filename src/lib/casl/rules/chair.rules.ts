import { AppAbility } from "../ability"
import { AbilityBuilder } from "@casl/ability"

export function applyChairRules(builder: AbilityBuilder<AppAbility>) {
  const { can, cannot } = builder;

  can("manage", "all"); // ALLOW: Superuser status - can do anything by default

  // Specific lifecycle actions only for the Chair:
  can("assignReviewer", "Proposal"); // ALLOW: Can pick which reviewers get which papers
  can("makeDecision", "Proposal");   // ALLOW: Can set status to 'Tentative' or 'Reject'
  can("finalizeDecision", "Proposal"); // ALLOW: Can issue the final 'Accepted' status

  // System Management:
  can("create", "GrantCycle"); // ALLOW: Can start a new academic year/semester cycle
  can("read", "GrantCycle");   // ALLOW: Can view cycle details
  can("update", "GrantCycle"); // ALLOW: Can change deadlines or dates

  // SAFETY RAIL:
  cannot("delete", "GrantCycle"); // BLOCK: Cannot delete a cycle (prevents accidental data loss)
}
