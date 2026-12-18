# CTRG Grant Review System

A web app that runs North South University's two-stage research grant review (CTRG), from proposal submission to the final grant amount. It replaces a manual process of emails, Word files and spreadsheets.

Built for CSE299 (Junior Design) at NSU, Spring 2026.

![SRC Chair dashboard](docs/dashboard.png)

## What it does

Three roles, each with its own dashboard:

- **SRC Chair (admin):** creates grant cycles, invites reviewers, assigns 1 to 4 reviewers per proposal, makes the Stage 1 and final decisions, and sets the approved amount.
- **Reviewer:** scores assigned proposals on an 8-part rubric (total out of 100), saves drafts, and submits a locked final review.
- **Principal Investigator (PI):** submits a proposal with files, tracks its status, and uploads a revision before the deadline.

| All proposals in a cycle | Stage 1 review form |
|---|---|
| ![Proposals list](docs/proposals.png) | ![Stage 1 review form](docs/stage1-review.png) |

## How a proposal moves

```
Draft → Submitted → Under Stage 1 Review ─┬─ Stage 1 Rejected
                                          ├─ Accepted (no corrections)
                                          └─ Revision Requested → Revised Proposal Submitted
                                               → Under Stage 2 Review → Final Accepted / Final Rejected
```

A proposal is always in exactly one of these states. A cron job flags revisions that miss their deadline.

![Proposal detail with reviews and final decision](docs/proposal-detail.png)

## Features

- **Two-stage review:** Stage 1 scoring with an automatic average against the cycle's acceptance threshold (default 70%). Stage 2 checks whether the revision addressed the comments.
- **Invite-only reviewers:** the chair sends a time-limited invitation link tied to one email address. The reviewer role is given only after that email signs in.
- **Permission rules with CASL:** for example, a PI can edit a proposal only while it is a draft or just submitted, and never after review starts. The same rules hide buttons in the UI and are checked again on the server.
- **One account, many roles:** one email per user, and a user with several roles picks one at login.
- **Files:** multiple uploads per proposal (up to 50 MB each) and a "download all" ZIP.
- **Documents:** Word review templates for each reviewer, a combined review for the chair, and PDF cycle reports with acceptance rates and reviewer workload.
- **Email:** assignment notices, invitations and password resets through Gmail SMTP.
- **Audit log:** every important action is recorded.

## Stack

Next.js 15 (App Router, TypeScript), Tailwind CSS v4, shadcn/ui, Better Auth, CASL, Prisma 7 + PostgreSQL (Prisma Postgres with Accelerate), Zod, Nodemailer, pdfkit, docx, cron-job.org.

## Run it

Full step-by-step guide: [docs/SETUP.md](docs/SETUP.md).

```bash
# first create .env (the variables are listed in step 5 of the guide)
npm install
npx prisma migrate deploy
npx prisma db seed      # creates the first SRC Chair account
npm run dev
```

Screenshots use made-up demo data.
