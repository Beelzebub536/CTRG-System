import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import {
  Document, Packer, Paragraph, Table, TableRow, TableCell,
  TextRun, WidthType, AlignmentType, BorderStyle, HeadingLevel,
  VerticalAlign, ShadingType,
} from "docx";

const SCORE_CRITERIA = [
  { label: "Originality of the proposed research", max: 15 },
  { label: "Clarity and rationality of research question, thesis, hypotheses", max: 15 },
  { label: "Literature review", max: 15 },
  { label: "Appropriateness of the methodology", max: 15 },
  { label: "Potential impact / Policy implication / Contribution to existing knowledge", max: 15 },
  { label: "Potential for publication / dissemination of results", max: 10 },
  { label: "Appropriateness of the proposed budget", max: 10 },
  { label: "Practicality of the proposed time frame", max: 5 },
];
const TOTAL_MAX = SCORE_CRITERIA.reduce((s, c) => s + c.max, 0); // 100

function headerRow(texts: string[], shaded = true): TableRow {
  return new TableRow({
    tableHeader: true,
    children: texts.map((text) =>
      new TableCell({
        shading: shaded ? { type: ShadingType.SOLID, color: "D9E2F3" } : undefined,
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text, bold: true, size: 20 })],
          }),
        ],
      }),
    ),
  });
}

function infoRow(label: string, value: string): TableRow {
  return new TableRow({
    children: [
      new TableCell({
        width: { size: 30, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.SOLID, color: "F2F2F2" },
        children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 20 })] })],
      }),
      new TableCell({
        width: { size: 70, type: WidthType.PERCENTAGE },
        children: [new Paragraph({ children: [new TextRun({ text: value, size: 20 })] })],
      }),
    ],
  });
}

function buildSingleReviewDoc(proposal: any, reviewer: any, existingReview?: any): Document {
  const scoreRows = SCORE_CRITERIA.map((c, i) => {
    const fieldNames = ["originality", "clarity", "litReview", "methodology", "impact", "publication", "budgetApprop", "timeframe"];
    const score = existingReview ? (existingReview[fieldNames[i]] ?? "") : "";
    return new TableRow({
      children: [
        new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: `${i + 1}. ${c.label}`, size: 20 })] })] }),
        new TableCell({
          width: { size: 15, type: WidthType.PERCENTAGE },
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `0 – ${c.max}`, size: 20, color: "555555" })] })],
        }),
        new TableCell({
          width: { size: 15, type: WidthType.PERCENTAGE },
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: score !== "" ? String(score) : "", size: 20 })] })],
        }),
      ],
    });
  });

  const totalScore = existingReview?.totalScore ?? "";

  return new Document({
    sections: [{
      children: [
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "NSU CTRG – Stage 1 Review Form", bold: true, size: 32 })],
        }),
        new Paragraph({ children: [new TextRun({ text: "" })] }),

        // Proposal info table
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            infoRow("Proposal Title", proposal.title),
            infoRow("Proposal Code", proposal.proposalCode),
            infoRow("PI Name", proposal.piName),
            infoRow("Department", proposal.piDepartment),
            infoRow("Grant Cycle", proposal.cycle?.title ?? ""),
            infoRow("Fund Requested", proposal.fundRequested ? `BDT ${Number(proposal.fundRequested).toLocaleString()}` : "—"),
            infoRow("Reviewer Name", reviewer?.user?.name ?? ""),
            infoRow("Review Date", new Date().toLocaleDateString("en-GB")),
          ],
        }),

        new Paragraph({ children: [new TextRun({ text: "" })] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "Section A: Scoring", bold: true, size: 24 })] }),
        new Paragraph({ children: [new TextRun({ text: "" })] }),

        // Score table
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            headerRow(["Criterion", "Max Score", "Score Awarded"]),
            ...scoreRows,
            new TableRow({
              children: [
                new TableCell({
                  columnSpan: 2,
                  shading: { type: ShadingType.SOLID, color: "D9E2F3" },
                  children: [new Paragraph({ children: [new TextRun({ text: `TOTAL (out of ${TOTAL_MAX})`, bold: true, size: 20 })] })],
                }),
                new TableCell({
                  shading: { type: ShadingType.SOLID, color: "D9E2F3" },
                  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: totalScore !== "" ? String(totalScore) : "", bold: true, size: 20 })] })],
                }),
              ],
            }),
          ],
        }),

        new Paragraph({ children: [new TextRun({ text: "" })] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "Section B: Narrative Comments", bold: true, size: 24 })] }),
        new Paragraph({ children: [new TextRun({ text: existingReview?.comments ?? "", size: 20 })] }),
        // Empty lines for writing space if no existing review
        ...(existingReview ? [] : Array(10).fill(new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "AAAAAA" } },
          children: [new TextRun({ text: " " })],
        }))),

        new Paragraph({ children: [new TextRun({ text: "" })] }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "Section C: Recommendation", bold: true, size: 24 })] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            headerRow(["Recommendation", "Mark (✓)"]),
            ...["Reject", "Accept (No Corrections Required)", "Tentatively Accept (Revision Required)"].map(
              (r) => new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r, size: 20 })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "" })] })] }),
                ],
              }),
            ),
          ],
        }),

        new Paragraph({ children: [new TextRun({ text: "" })] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            infoRow("Reviewer Signature", ""),
            infoRow("Date", ""),
          ],
        }),
      ],
    }],
  });
}

function buildCombinedReviewDoc(proposal: any): Document {
  const sections: any[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: "NSU CTRG – Combined Review Report", bold: true, size: 32 })],
    }),
    new Paragraph({ children: [new TextRun({ text: "" })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        infoRow("Proposal Title", proposal.title),
        infoRow("Proposal Code", proposal.proposalCode),
        infoRow("PI Name", proposal.piName),
        infoRow("Department", proposal.piDepartment),
        infoRow("Grant Cycle", proposal.cycle?.title ?? ""),
        infoRow("Generated", new Date().toLocaleDateString("en-GB")),
      ],
    }),
    new Paragraph({ children: [new TextRun({ text: "" })] }),
  ];

  const submittedReviews = proposal.assignments
    .filter((a: any) => a.stage1Review?.status === "SUBMITTED")
    .map((a: any) => ({ reviewer: a.reviewer, review: a.stage1Review }));

  if (submittedReviews.length === 0) {
    sections.push(new Paragraph({ children: [new TextRun({ text: "No reviews submitted yet.", italics: true, size: 20 })] }));
  }

  for (let i = 0; i < submittedReviews.length; i++) {
    const { reviewer, review } = submittedReviews[i];
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: `Reviewer ${i + 1}: ${reviewer.user.name}`, bold: true, size: 24 })],
      }),
      new Paragraph({ children: [new TextRun({ text: "" })] }),
    );

    const fieldNames = ["originality", "clarity", "litReview", "methodology", "impact", "publication", "budgetApprop", "timeframe"];
    sections.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          headerRow(["Criterion", "Max", "Score"]),
          ...SCORE_CRITERIA.map((c, idx) =>
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: c.label, size: 20 })] })] }),
                new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(c.max), size: 20 })] })] }),
                new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(review[fieldNames[idx]] ?? 0), size: 20 })] })] }),
              ],
            }),
          ),
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 2,
                shading: { type: ShadingType.SOLID, color: "D9E2F3" },
                children: [new Paragraph({ children: [new TextRun({ text: "TOTAL", bold: true, size: 20 })] })],
              }),
              new TableCell({
                shading: { type: ShadingType.SOLID, color: "D9E2F3" },
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(review.totalScore ?? 0), bold: true, size: 20 })] })],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({ children: [new TextRun({ text: "" })] }),
      new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: "Comments:", bold: true, size: 22 })] }),
      new Paragraph({ children: [new TextRun({ text: review.comments ?? "(No comments provided)", size: 20 })] }),
      new Paragraph({ children: [new TextRun({ text: "" })] }),
    );
  }

  // Score summary table across all reviewers
  if (submittedReviews.length > 1) {
    const avg = submittedReviews.reduce((s: number, r: any) => s + (r.review.totalScore ?? 0), 0) / submittedReviews.length;
    sections.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: "Summary", bold: true, size: 24 })] }),
      new Table({
        width: { size: 60, type: WidthType.PERCENTAGE },
        rows: [
          headerRow(["Reviewer", "Total Score"]),
          ...submittedReviews.map((r: any, i: number) =>
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r.reviewer.user.name, size: 20 })] })] }),
                new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(r.review.totalScore ?? 0), size: 20 })] })] }),
              ],
            }),
          ),
          new TableRow({
            children: [
              new TableCell({ shading: { type: ShadingType.SOLID, color: "D9E2F3" }, children: [new Paragraph({ children: [new TextRun({ text: "Average", bold: true, size: 20 })] })] }),
              new TableCell({ shading: { type: ShadingType.SOLID, color: "D9E2F3" }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: avg.toFixed(1), bold: true, size: 20 })] })] }),
            ],
          }),
        ],
      }),
    );
  }

  return new Document({ sections: [{ children: sections }] });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();

  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const proposalId = searchParams.get("proposalId");
  const type = searchParams.get("type") ?? "combined"; // "single" | "combined"
  const assignmentId = searchParams.get("assignmentId");

  if (!proposalId)
    return NextResponse.json(
      { error: "proposalId required" },
      { status: 400 }
    );

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId, isDeleted: false },
    include: {
      cycle: { select: { title: true } },
      assignments: {
        include: {
          reviewer: { include: { user: { select: { name: true } } } },
          stage1Review: true,
        },
      },
    },
  });

  if (!proposal)
    return NextResponse.json(
      { error: "Proposal not found" },
      { status: 404 }
    );

  let doc: Document;

  if (type === "single") {
    if (!assignmentId)
      return NextResponse.json(
        { error: "assignmentId required for single template" },
        { status: 400 }
      );

    // ✅ Properly typed assignment
    type Assignment = (typeof proposal.assignments)[number];

    const assignment = proposal.assignments.find(
      (a: Assignment) => a.id === assignmentId
    );

    if (!assignment)
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );

    doc = buildSingleReviewDoc(
      proposal,
      assignment.reviewer,
      assignment.stage1Review
    );
  } else {
    doc = buildCombinedReviewDoc(proposal);
  }

  // ✅ Generate buffer
  const buffer = await Packer.toBuffer(doc);

  // ✅ FIX: Convert Buffer → ArrayBuffer (required by NextResponse)
const arrayBuffer = new Uint8Array(buffer).buffer;

  const fileName =
    type === "combined"
      ? `combined-review-${proposal.proposalCode.slice(0, 8)}.docx`
      : `review-template-${proposal.proposalCode.slice(0, 8)}.docx`;

  return new NextResponse(arrayBuffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
}