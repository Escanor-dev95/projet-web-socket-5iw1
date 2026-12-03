import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { prisma } from './db';

export let io: Server;

export function initSocket(server: HttpServer) {
	io = new Server(server);

	io.use(async (socket, next) => {
		const id = Number(socket.handshake.auth.userId);
		const user = Number.isInteger(id)
			? await prisma.user.findUnique({ where: { id }, select: { id: true, username: true, role: true } })
			: null;
		if (!user) return next(new Error('Non connecté'));
		socket.data.user = user;
		next();
	});

	io.on('connection', (socket) => {
		socket.on('room:join', ({ lotId }, ack) => {
			socket.join(`lot:${lotId}`);
			ack?.({ ok: true });
		});

		socket.on('room:leave', ({ lotId }) => {
			socket.leave(`lot:${lotId}`);
		});
	});
}
