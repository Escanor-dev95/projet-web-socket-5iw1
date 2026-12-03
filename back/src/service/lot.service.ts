import { LotStatus, type Lot } from "@prisma/client";
import { prisma } from "../db";
import { notify } from "./notification.service";
import { sendDashboard } from "./dashboard.service";
import { io } from "../socket";

const timers = new Map<number, NodeJS.Timeout>();

type CreateLotInput = {
  title: string;
  description?: string;
  imageUrl?: string;
  startingPrice: number;
  durationSec: number;
};

export function createLot(input: CreateLotInput, createdById: number) {
  return prisma.lot.create({
    data: { ...input, currentPrice: input.startingPrice, createdById },
  });
}

export function listLots(status?: LotStatus) {
  return prisma.lot.findMany({
    where: { status },
    orderBy: { createdAt: "desc" },
  });
}

export function getLot(id: number) {
  return prisma.lot.findUnique({ where: { id } });
}

export async function openLot(lot: Lot) {
  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + lot.durationSec * 1000);
  const opened = await prisma.lot.update({
    where: { id: lot.id },
    data: { status: LotStatus.OPEN, startsAt, endsAt },
  });
  scheduleClose(lot.id, endsAt);
  await sendDashboard();
  return opened;
}

export function scheduleClose(lotId: number, endsAt: Date) {
  clearTimeout(timers.get(lotId));
  const delay = Math.max(0, endsAt.getTime() - Date.now());
  const timer = setTimeout(() => {
    closeLot(lotId).catch((err) => console.error(`Fermeture du lot ${lotId} impossible :`, err));
  }, delay);
  timers.set(lotId, timer);
}

export async function closeLot(lotId: number) {
  timers.delete(lotId);

  const lot = await getLot(lotId);
  if (!lot || lot.status !== LotStatus.OPEN) return;

  const bestBid = await prisma.bid.findFirst({
    where: { lotId },
    orderBy: { amount: "desc" },
    include: { user: { select: { username: true } } },
  });

  await prisma.lot.update({
    where: { id: lotId },
    data: { status: LotStatus.CLOSED, winnerId: bestBid?.userId ?? null },
  });
  await sendDashboard();

  io.to(`lot:${lotId}`).emit("lot:closed", {
    lotId,
    winner: bestBid?.user.username ?? null,
    finalPrice: bestBid?.amount ?? lot.currentPrice,
  });

  if (bestBid) {
    await notify(bestBid.userId, "WON", {
      lotId: lot.id,
      lotTitle: lot.title,
      finalPrice: bestBid.amount,
    });
  }
}

export async function restoreTimers() {
  const openLots = await prisma.lot.findMany({ where: { status: LotStatus.OPEN } });
  for (const lot of openLots) {
    scheduleClose(lot.id, lot.endsAt ?? new Date());
  }
  return openLots.length;
}
