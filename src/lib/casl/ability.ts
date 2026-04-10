// src/lib/casl/ability.ts
import { MongoAbility } from "@casl/ability"
import {
  Proposal,
  User,
  ReviewerProfile,
  PIProfile,
  GrantCycle
} from "@/generated/prisma/client"

export type Actions =
  | "create"
  | "read"
  | "update"
  | "delete"
  | "assignReviewer"
  | "reviewStage1"
  | "reviewStage2"
  | "submitRevision"
  | "makeDecision"
  | "finalizeDecision"
  | "manage"

export type Subjects =
  | "all"
  | "Proposal"
  | "User"
  | "ReviewerProfile"
  | "PIProfile"
  | "GrantCycle"
  | { type: "Proposal"; object: Proposal }
  | { type: "User"; object: User }
  | { type: "ReviewerProfile"; object: ReviewerProfile }
  | { type: "PIProfile"; object: PIProfile }
  | { type: "GrantCycle"; object: GrantCycle }

export type AppAbility = MongoAbility<[Actions, Subjects]>