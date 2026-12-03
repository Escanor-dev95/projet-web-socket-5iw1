import { LotStatus } from '@prisma/client';
import { prisma } from '../db';

export async function placeBid(lotId: number, userId: number, amount: number) {
	const lot = await prisma.lot.findUnique({ where: { id: lotId } });
	if (!lot) return { ok: false as const, reason: 'Lot introuvable' };
	if (lot.status === LotStatus.PENDING) return { ok: false as const, reason: "La vente n'a pas commencé" };
	if (lot.status === LotStatus.CLOSED) return { ok: false as const, reason: 'Le lot est clos' };
	if (!Number.isInteger(amount) || amount <= lot.currentPrice) {
		return { ok: false as const, reason: "L'offre doit dépasser le prix courant" };
	}

	const bid = await prisma.bid.create({ data: { lotId, userId, amount } });
	const updatedLot = await prisma.lot.update({
		where: { id: lotId },
		data: { currentPrice: amount },
	});
	return { ok: true as const, bid, lot: updatedLot };
}
