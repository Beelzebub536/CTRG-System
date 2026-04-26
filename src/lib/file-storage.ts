import prisma from "@/lib/prisma";
import { FileType } from "@/generated/prisma/client";

export async function saveFileToDB(
  proposalId: string,
  originalName: string,
  type: FileType,
  buffer: Buffer,
  version = 1,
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

export async function getFileFromDB(fileId: string) {
  return prisma.file.findUnique({
    where: { id: fileId, isDeleted: false },
    select: { id: true, name: true, type: true, size: true, data: true },
  });
}

// import prisma from "@/lib/prisma";
// import { FileType } from "@/generated/prisma/client";

// export async function saveFileToDB(
//   proposalId: string,
//   originalName: string,
//   type: FileType,
//   buffer: Buffer
// ) {
//   const file = await prisma.file.create({
//     data: {
//       name: originalName,
//       url: "db://pending",
//       type,
//       size: buffer.length,
//       data: buffer,
//       proposalId,
//     },
//   });
//   await prisma.file.update({ where: { id: file.id }, data: { url: `db://${file.id}` } });
//   return file;
// }

// export async function getFileFromDB(fileId: string) {
//   return prisma.file.findUnique({
//     where: { id: fileId, isDeleted: false },
//     select: { id: true, name: true, type: true, size: true, data: true },
//   });
// }
