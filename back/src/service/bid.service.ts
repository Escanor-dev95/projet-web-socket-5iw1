import { LotStatus } from '@prisma/client';
import { prisma } from '../db';
import { scheduleClose } from './lot.service';
import { notify } from './notification.service';

const EXTENSION_MS = 30_000;

export async function placeBid(lotId: number, userId: number, amount: number) {
	if (!Number.isInteger(amount)) return { ok: false as const, reason: 'Montant invalide' };

	const { count } = await prisma.lot.updateMany({
		where: { id: lotId, status: LotStatus.OPEN, currentPrice: { lt: amount } },
		data: { currentPrice: amount },
	});

	if (count === 0) {
		const lot = await prisma.lot.findUnique({ where: { id: lotId } });
		if (!lot) return { ok: false as const, reason: 'Lot introuvable' };
		if (lot.status === LotStatus.PENDING) return { ok: false as const, reason: "La vente n'a pas commencé" };
		if (lot.status === LotStatus.CLOSED) return { ok: false as const, reason: 'Le lot est clos' };
		return { ok: false as const, reason: "L'offre doit dépasser le prix courant" };
	}

	const previousBid = await prisma.bid.findFirst({
		where: { lotId: lotId },
		orderBy: { amount: 'desc' },
	});
	const bid = await prisma.bid.create({ data: { lotId, userId, amount } });
	let lot = await prisma.lot.findUniqueOrThrow({ where: { id: lotId } });

	if (lot.endsAt && lot.endsAt.getTime() - Date.now() < EXTENSION_MS) {
		const endsAt = new Date(lot.endsAt.getTime() + EXTENSION_MS);
		lot = await prisma.lot.update({ where: { id: lotId }, data: { endsAt } });
		scheduleClose(lotId, endsAt);
	}

	if (previousBid && previousBid.userId !== userId) {
		await notify(previousBid.userId, 'OUTBID', {
			lotId,
			lotTitle: lot.title,
			newPrice: amount,
		});
	}

	return { ok: true as const, bid, lot };
}
