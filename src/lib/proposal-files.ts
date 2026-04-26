import { FileType } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { saveFileToDB } from "@/lib/file-storage";

const DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;

export function maxUploadBytes(): number {
  const raw = process.env.MAX_UPLOAD_BYTES;
  if (!raw) return DEFAULT_MAX_FILE_BYTES;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_FILE_BYTES;
}

export function validateUploadSizes(
  formData: FormData,
  limit: number,
  keys: { key: string; multiple?: boolean }[],
): string | null {
  for (const { key, multiple } of keys) {
    const entries = multiple ? formData.getAll(key) : [formData.get(key)];
    for (const item of entries) {
      if (item instanceof File && item.size > 0 && item.size > limit) {
        return `File "${item.name}" exceeds the maximum size of ${Math.round(limit / (1024 * 1024))} MB.`;
      }
    }
  }
  return null;
}

export async function saveSupplementaryFromForm(
  proposalId: string,
  formData: FormData,
  limit: number,
) {
  const items = formData.getAll("supplementary");
  for (const item of items) {
    if (!(item instanceof File) || item.size <= 0) continue;
    if (item.size > limit) throw new Error("SUPPLEMENTARY_TOO_LARGE");
    await saveFileToDB(
      proposalId,
      item.name,
      FileType.SUPPLEMENTARY,
      Buffer.from(await item.arrayBuffer()),
    );
  }
}

export async function replaceProposalFileOfType(
  proposalId: string,
  type: FileType,
  file: File,
  limit: number,
) {
  if (file.size > limit) throw new Error("FILE_TOO_LARGE");

  // Find current max version for this type
  const existing = await prisma.file.findMany({
    where: { proposalId, type },
    select: { version: true },
    orderBy: { version: "desc" },
    take: 1,
  });
  const nextVersion = (existing[0]?.version ?? 0) + 1;

  // Soft-delete old active files (keep them as version history)
  await prisma.file.updateMany({
    where: { proposalId, type, isDeleted: false },
    data: { isDeleted: true, deletedAt: new Date() },
  });

  await saveFileToDBVersioned(
    proposalId,
    file.name,
    type,
    Buffer.from(await file.arrayBuffer()),
    nextVersion,
  );
}

async function saveFileToDBVersioned(
  proposalId: string,
  originalName: string,
  type: FileType,
  buffer: Buffer,
  version: number,
) {
  const file = await prisma.file.create({
    data: {
      name: originalName,
      url: "db://pending",
      type,
      size: buffer.length,
      data: buffer,
      proposalId,
      version,
    },
  });
  await prisma.file.update({
    where: { id: file.id },
    data: { url: `db://${file.id}` },
  });
  return file;
}

// import { FileType } from "@/generated/prisma/client";
// import prisma from "@/lib/prisma";
// import { saveFileToDB } from "@/lib/file-storage";

// const DEFAULT_MAX_FILE_BYTES = 50 * 1024 * 1024;

// export function maxUploadBytes(): number {
//   const raw = process.env.MAX_UPLOAD_BYTES;
//   if (!raw) return DEFAULT_MAX_FILE_BYTES;
//   const n = parseInt(raw, 10);
//   return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_FILE_BYTES;
// }

// export function validateUploadSizes(
//   formData: FormData,
//   limit: number,
//   keys: { key: string; multiple?: boolean }[],
// ): string | null {
//   for (const { key, multiple } of keys) {
//     const entries = multiple ? formData.getAll(key) : [formData.get(key)];
//     for (const item of entries) {
//       if (item instanceof File && item.size > 0 && item.size > limit) {
//         return `File "${item.name}" exceeds the maximum size of ${Math.round(limit / (1024 * 1024))} MB.`;
//       }
//     }
//   }
//   return null;
// }

// export async function saveSupplementaryFromForm(
//   proposalId: string,
//   formData: FormData,
//   limit: number,
// ) {
//   for (const item of formData.getAll("supplementary")) {
//     if (!(item instanceof File) || item.size <= 0) continue;
//     if (item.size > limit) {
//       throw new Error("SUPPLEMENTARY_TOO_LARGE");
//     }
//     await saveFileToDB(
//       proposalId,
//       item.name,
//       FileType.SUPPLEMENTARY,
//       Buffer.from(await item.arrayBuffer()),
//     );
//   }
// }

// export async function replaceProposalFileOfType(
//   proposalId: string,
//   type: FileType,
//   file: File,
//   limit: number,
// ) {
//   if (file.size > limit) {
//     throw new Error("FILE_TOO_LARGE");
//   }
//   await prisma.file.updateMany({
//     where: { proposalId, type, isDeleted: false },
//     data: { isDeleted: true, deletedAt: new Date() },
//   });
//   await saveFileToDB(
//     proposalId,
//     file.name,
//     type,
//     Buffer.from(await file.arrayBuffer()),
//   );
// }
