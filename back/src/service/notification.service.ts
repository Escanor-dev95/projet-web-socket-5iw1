import type { Response } from 'express';
import type { Notification, NotificationType, Prisma } from '@prisma/client';
import { prisma } from '../db';

const clients = new Map<number, Response[]>();

function send(res: Response, notification: Notification) {
	res.write(`id: ${notification.id}\n`);
	res.write('event: notification\n');
	res.write(`data: ${JSON.stringify(notification)}\n\n`);
}

export function addClient(userId: number, res: Response) {
	clients.set(userId, [...(clients.get(userId) ?? []), res]);
}

export function removeClient(userId: number, res: Response) {
	clients.set(
		userId,
		(clients.get(userId) ?? []).filter((client) => client !== res),
	);
}

export async function sendMissed(userId: number, res: Response, lastEventId: number) {
	const missed = await prisma.notification.findMany({
		where: { userId, id: { gt: lastEventId } },
		orderBy: { id: 'asc' },
	});
	missed.forEach((notification) => send(res, notification));
}

export async function notify(userId: number, type: NotificationType, payload: Prisma.InputJsonValue) {
	const notification = await prisma.notification.create({
		data: { userId, type, payload },
	});
	clients.get(userId)?.forEach((res) => send(res, notification));
}
