import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
// @ts-ignore
import PDFDocument from "pdfkit";

function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  UNDER_STAGE_1_REVIEW: "Under Stage 1 Review",
  STAGE_1_REJECTED: "Stage 1 Rejected",
  ACCEPTED__NO_CORRECTIONS: "Accepted (No Corrections)",
  TENTATIVELY_ACCEPTED: "Tentatively Accepted",
  REVISION_REQUESTED: "Revision Requested",
  REVISED_PROPOSAL_SUBMITTED: "Revised Proposal Submitted",
  UNDER_STAGE_2_REVIEW: "Under Stage 2 Review",
  FINAL_ACCEPTED: "Final Accepted",
  FINAL_REJECTED: "Final Rejected",
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ cycleId: string }> },
) {
  const session = await getServerSession();

  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { cycleId } = await params;
  const { searchParams } = new URL(req.url);
  const proposalId = searchParams.get("proposalId");

  const cycle = await prisma.grantCycle.findUnique({
    where: { id: cycleId },
  });

  if (!cycle)
    return NextResponse.json({ error: "Cycle not found" }, { status: 404 });

  const proposals = await prisma.proposal.findMany({
    where: {
      cycleId,
      isDeleted: false,
      ...(proposalId ? { id: proposalId } : {}),
    },
    include: {
      assignments: {
        include: {
          reviewer: { include: { user: { select: { name: true } } } },
          stage1Review: true,
          stage2Review: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  // ✅ Infer types properly
  type Proposal = (typeof proposals)[number];
  type Assignment = Proposal["assignments"][number];

  // ── Build PDF ─────────────────────────────────────────────
  const doc = new PDFDocument({ margin: 50, size: "A4" });
  const bufferPromise = streamToBuffer(doc);

  const NSU_BLUE = "#061742";
  const pageWidth = doc.page.width - 100;

  function sectionHeader(text: string) {
    doc.moveDown(0.5);
    doc
      .fillColor(NSU_BLUE)
      .fontSize(13)
      .font("Helvetica-Bold")
      .text(text, { underline: true });
    doc.fillColor("black").font("Helvetica").fontSize(10);
    doc.moveDown(0.3);
  }

  function drawHLine() {
    doc
      .moveTo(50, doc.y)
      .lineTo(doc.page.width - 50, doc.y)
      .strokeColor("#CCCCCC")
      .stroke();
    doc.moveDown(0.4);
  }

  function kv(label: string, value: string) {
    doc
      .fontSize(10)
      .font("Helvetica-Bold")
      .text(`${label}: `, { continued: true });
    doc.font("Helvetica").text(value || "—");
  }

  // ── Summary calculations (FIXED TYPES) ───────────────────
  const total = proposals.length;

  const finalAccepted = proposals.filter(
    (p: Proposal) => p.status === "FINAL_ACCEPTED",
  ).length;

  const finalRejected = proposals.filter(
    (p: Proposal) => p.status === "FINAL_REJECTED",
  ).length;

  const stage1Accepted = proposals.filter((p: Proposal) =>
    [
      "ACCEPTED__NO_CORRECTIONS",
      "TENTATIVELY_ACCEPTED",
      "REVISION_REQUESTED",
      "REVISED_PROPOSAL_SUBMITTED",
      "UNDER_STAGE_2_REVIEW",
      "FINAL_ACCEPTED",
    ].includes(p.status),
  ).length;

  // ── Cover Page ───────────────────────────────────────────
  doc.fillColor(NSU_BLUE).rect(50, 50, pageWidth, 60).fill();
  doc
    .fillColor("white")
    .fontSize(18)
    .font("Helvetica-Bold")
    .text("NSU CTRG Grant Cycle Report", 60, 65, { width: pageWidth - 20 });

  doc.fontSize(12).font("Helvetica").text(cycle.title, 60, 95);
  doc.fillColor("black");
  doc.moveDown(2);

  sectionHeader("Cycle Summary");
  kv("Total Proposals", String(total));
  kv(
    "Stage 1 Acceptance Rate",
    total ? `${((stage1Accepted / total) * 100).toFixed(1)}%` : "N/A",
  );
  kv(
    "Final Acceptance Rate",
    total ? `${((finalAccepted / total) * 100).toFixed(1)}%` : "N/A",
  );
  kv("Final Accepted", String(finalAccepted));
  kv("Final Rejected", String(finalRejected));

  drawHLine();

  // ── Status breakdown (FIXED TYPES) ───────────────────────
  const statusCounts: Record<string, number> = {};

  for (const p of proposals as Proposal[]) {
    statusCounts[p.status] = (statusCounts[p.status] ?? 0) + 1;
  }

  for (const [status, count] of Object.entries(statusCounts)) {
    doc.text(`• ${STATUS_LABELS[status] ?? status}: ${count}`);
  }

  // ── Proposal pages ───────────────────────────────────────
  for (const p of proposals as Proposal[]) {
    doc.addPage();

    doc.fillColor(NSU_BLUE).rect(50, 50, pageWidth, 40).fill();
    doc
      .fillColor("white")
      .fontSize(11)
      .font("Helvetica-Bold")
      .text(p.title, 60, 58, { width: pageWidth - 80 });

    doc.fillColor("black");
    doc.moveDown(2);

    sectionHeader("Proposal Details");
    kv("PI Name", p.piName);
    kv("Department", p.piDepartment);
    kv("PI Email", p.piEmail);

    drawHLine();

    const submitted = p.assignments.filter(
      (a: Assignment) => a.stage1Review?.status === "SUBMITTED",
    );

    if (submitted.length > 0) {
      sectionHeader(`Stage 1 Reviews (${submitted.length})`);

      const avgScore =
        submitted.reduce(
          (s: number, a: Assignment) => s + (a.stage1Review?.totalScore ?? 0),
          0,
        ) / submitted.length;

      doc.text(`Average Score: ${avgScore.toFixed(1)} / 100`);

      for (let i = 0; i < submitted.length; i++) {
        const { reviewer, stage1Review } = submitted[i];

        doc.text(
          `Reviewer ${i + 1}: ${reviewer.user.name} — ${stage1Review?.totalScore ?? 0}`,
        );
      }
    }
  }

  doc.end();

  const buffer = await bufferPromise;

  // ✅ FINAL FIX: Buffer → ArrayBuffer (safe)
  const arrayBuffer = new Uint8Array(buffer).buffer;

  const fileName = proposalId
    ? `proposal-report-${proposalId}.pdf`
    : `cycle-report-${cycle.title.replace(/\s+/g, "-")}.pdf`;

  return new NextResponse(arrayBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
}
