import { AbilityBuilder } from "@casl/ability";
import { AppAbility } from "../ability";

export function applyReviewerRules(
  builder: AbilityBuilder<AppAbility>,
  userId: string,
) {
  const { can, cannot } = builder;

  // Own profile
  can("read", "ReviewerProfile", { userId });

  // can("read", "Proposal", { "assignments.reviewerProfileId": userId });
    can("read", "Proposal");
  can("reviewStage1", "Proposal");
  can("reviewStage2", "Proposal");

  // Reviewers can never modify proposals directly
  cannot("create", "Proposal");
  cannot("update", "Proposal");
  cannot("delete", "Proposal");
}

// import { AbilityBuilder } from "@casl/ability";
// import { ProposalStatus } from "@prisma/client";
// import { AppAbility } from "../ability";

// export function applyReviewerRules(
//   builder: AbilityBuilder<AppAbility>,
//   userId: string,
// ) {
//   const { can, cannot } = builder;

//   can("read", "ReviewerProfile", {
//     userId: userId, // ALLOW: Can view their own settings/expertise
//   });

//   can("read", "Proposal", {
//     assignments: {
//       some: { reviewerProfileId: userId }, // ALLOW: Can see a proposal ONLY if assigned to them
//     },
//   } as any);

//   can("reviewStage1", "Proposal", {
//     assignments: { some: { reviewerProfileId: userId } }, // ALLOW: Can score Stage 1...
//     status: ProposalStatus.UNDER_STAGE_1_REVIEW, // ...ONLY while proposal is in that phase
//   } as any);

//   can("reviewStage2", "Proposal", {
//     assignments: { some: { reviewerProfileId: userId } }, // ALLOW: Can verify Stage 2 revisions...
//     status: ProposalStatus.UNDER_STAGE_2_REVIEW, // ...ONLY while proposal is in that phase
//   } as any);

//   cannot("update", "Proposal"); // BLOCK: Reviewers can NEVER change the PI's proposal text
//   cannot("delete", "Proposal"); // BLOCK: Reviewers can NEVER delete proposals
// }
