import { LotStatus } from "@prisma/client";
import { prisma } from "../db";

export class LotError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type CreateLotInput = {
  title: string;
  description?: string;
  imageUrl?: string;
  startingPrice: number;
  durationSec: number;
};

export function createLot(input: CreateLotInput, createdById: number) {
  return prisma.lot.create({
    data: {
      title: input.title,
      description: input.description,
      imageUrl: input.imageUrl,
      startingPrice: input.startingPrice,
      currentPrice: input.startingPrice,
      durationSec: input.durationSec,
      createdById,
    },
  });
}

export function listLots(status?: LotStatus) {
  return prisma.lot.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    include: { winner: { select: { id: true, username: true } } },
  });
}

export async function getLot(id: number) {
  const lot = await prisma.lot.findUnique({
    where: { id },
    include: { winner: { select: { id: true, username: true } } },
  });
  if (!lot) throw new LotError(404, "Lot introuvable");
  return lot;
}

export async function openLot(id: number) {
  const lot = await getLot(id);
  if (lot.status !== LotStatus.PENDING) throw new LotError(409, "Ce lot a déjà été ouvert");

  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + lot.durationSec * 1000);
  const opened = await prisma.lot.update({
    where: { id },
    data: { status: LotStatus.OPEN, startsAt, endsAt },
  });
  return opened;
}
