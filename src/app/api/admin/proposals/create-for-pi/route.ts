import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import {
  maxUploadBytes,
  validateUploadSizes,
  saveSupplementaryFromForm,
  replaceProposalFileOfType,
} from "@/lib/proposal-files";
import { FileType } from "@/generated/prisma/client";
import { saveFileToDB } from "@/lib/file-storage";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const fd = await req.formData();
  const title = (fd.get("title") as string)?.trim();
  const piName = (fd.get("piName") as string)?.trim();
  const piEmail = (fd.get("piEmail") as string)?.trim();
  const piDepartment = (fd.get("piDepartment") as string)?.trim();
  const cycleId = (fd.get("cycleId") as string)?.trim();
  const status = (fd.get("status") as string) ?? "DRAFT";
  const fundRequested = fd.get("fundRequested")
    ? Number(fd.get("fundRequested"))
    : null;
  const coInvestigators =
    (fd.get("coInvestigators") as string)
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [];

  if (!title || !piName || !piEmail || !piDepartment || !cycleId)
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );

  const cycle = await prisma.grantCycle.findUnique({ where: { id: cycleId } });
  if (!cycle)
    return NextResponse.json({ error: "Cycle not found" }, { status: 404 });

  // Find the PI user by email to get their piProfile
  const piUser = await prisma.user.findUnique({
    where: { email: piEmail },
    include: { piProfile: true },
  });

  let piProfileId: string;
  if (piUser?.piProfile) {
    piProfileId = piUser.piProfile.userId;
  } else {
    // Create a provisional PI profile if PI hasn't registered yet
    // Use admin's id as a fallback placeholder — must be a real PI profile
    return NextResponse.json(
      {
        error: `No PI account found for ${piEmail}. Please invite them first.`,
      },
      { status: 400 },
    );
  }

  const proposal = await prisma.proposal.create({
    data: {
      title,
      piName,
      piEmail,
      piDepartment,
      cycleId,
      piProfileId,
      status: status as any,
      fundRequested: fundRequested ?? undefined,
      coInvestigators,
    },
  });

  const limit = maxUploadBytes();
  const fp = fd.get("fullProposal");
  if (fp instanceof File && fp.size > 0)
    await saveFileToDB(
      proposal.id,
      fp.name,
      FileType.FULL_PROPOSAL,
      Buffer.from(await fp.arrayBuffer()),
    );

  const gt = fd.get("grantTemplate");
  if (gt instanceof File && gt.size > 0)
    await saveFileToDB(
      proposal.id,
      gt.name,
      FileType.GRANT_TEMPLATE,
      Buffer.from(await gt.arrayBuffer()),
    );

  await saveSupplementaryFromForm(proposal.id, fd, limit);

  await log(session.user.id, "ADMIN_CREATED_PROPOSAL_FOR_PI", proposal.id, {
    piEmail,
  });
  return NextResponse.json({ proposalId: proposal.id });
}
