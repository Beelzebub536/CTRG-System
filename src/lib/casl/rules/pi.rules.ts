import { AbilityBuilder } from "@casl/ability";
import { ProposalStatus } from "@/generated/prisma/client";
import { AppAbility } from "../ability";

export function applyPIRules(builder: AbilityBuilder<AppAbility>, userId: string) {
  const { can, cannot } = builder;

  can("create", "Proposal"); // ALLOW: Can start a new application

  can("read", "Proposal", { 
    piProfileId: userId,      // ALLOW: Can see proposals ONLY if they are the owner
  });

  can("update", "Proposal", { 
    piProfileId: userId,               // ALLOW: Can edit their own proposal...
    status: ProposalStatus.SUBMITTED,  // ...BUT only while it's in the initial 'Submitted' state
  });

  can("submitRevision", "Proposal", {
    piProfileId: userId,                        // ALLOW: Can upload a revised version...
    status: ProposalStatus.REVISION_REQUESTED,  // ...ONLY if the Chair explicitly asked for it
  });

  // BLOCK: Cannot edit once the review process has actually started
  cannot("update", "Proposal", { status: ProposalStatus.UNDER_STAGE_1_REVIEW });
  cannot("update", "Proposal", { status: ProposalStatus.UNDER_STAGE_2_REVIEW });

  // BLOCK: Cannot edit once a final decision (Pass/Fail) has been made
  cannot("update", "Proposal", { status: ProposalStatus.FINAL_ACCEPTED });
  cannot("update", "Proposal", { status: ProposalStatus.FINAL_REJECTED });
}
