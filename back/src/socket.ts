import type { Server as HttpServer } from 'node:http';
import { Server, type DefaultEventsMap } from 'socket.io';
import { prisma } from './db';
import { authenticate, hasSameOrigin, isSessionActive, type SessionIdentity } from './session';
import { placeBid } from './service/bid.service';
import { getLot } from './service/lot.service';
import { sendDashboard } from './service/dashboard.service';

type SocketData = Partial<SessionIdentity> & {
	pendingJoins?: Map<number, ReturnType<typeof getLot>>;
	typing?: Map<string, NodeJS.Timeout>;
};
export let io: Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>;

function validLotId(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2_147_483_647;
}

export function roomParticipants(room: string, typingOnly = false) {
	// Un même utilisateur peut avoir plusieurs onglets dans la salle.
	const participants = new Map<number, SessionIdentity['user']>();
	for (const socketId of io.sockets.adapter.rooms.get(room) ?? []) {
		const data = io.sockets.sockets.get(socketId)?.data;
		if (typingOnly && !data?.typing?.has(room)) continue;
		const user = data?.user;
		if (user) participants.set(user.id, user);
	}
	return participants;
}

export function initSocket(server: HttpServer) {
	io = new Server(server, {
		transports: ['websocket'],
		allowRequest: (req, callback) => callback(null, hasSameOrigin(req.headers)),
	});

	io.use(async (socket, next) => {
		try {
			const identity = await authenticate(socket.request.headers.cookie);
			if (!identity) return next(new Error('Non connecté'));
			socket.data = identity;
			next();
		} catch (error) {
			console.error('Authentification WebSocket impossible', error);
			next(new Error('Authentification indisponible'));
		}
	});

	function sendPresence(room: string) {
		if (!room.startsWith('lot:')) return;
		io.to(room).emit('room:presence', {
			lotId: Number(room.slice(4)),
			participants: [...roomParticipants(room).values()],
		});
		sendDashboard().catch((error) => console.error('Mise à jour du tableau de bord impossible', error));
	}

	function sendTyping(room: string) {
		io.to(room).emit('chat:typing', {
			lotId: Number(room.slice(4)),
			usernames: [...roomParticipants(room, true).values()].map(user => user.username),
		});
	}

	function stopTyping(room: string, socketId: string) {
		const typing = io.sockets.sockets.get(socketId)?.data.typing;
		clearTimeout(typing?.get(room));
		if (typing?.delete(room)) sendTyping(room);
	}

	io.sockets.adapter.on('join-room', sendPresence);
	io.sockets.adapter.on('leave-room', sendPresence);
	io.sockets.adapter.on('leave-room', stopTyping);

	io.on('connection', (socket) => {
		const { session, user } = socket.data;
		if (!session || !user || !isSessionActive(session)) {
			socket.disconnect(true);
			return;
		}

		const closeSocket = () => socket.disconnect(true);
		session.connections.add(closeSocket);
		socket.once('disconnect', () => session.connections.delete(closeSocket));

		// Une sortie pendant la lecture en base annule l'entrée en cours.
		const pendingJoins = new Map<number, ReturnType<typeof getLot>>();
		socket.data.pendingJoins = pendingJoins;

		socket.on('room:join', async (data, ack) => {
			if (ack !== undefined && typeof ack !== 'function') return;
			const lotId = data?.lotId;
			if (!validLotId(lotId)) return ack?.({ ok: false, reason: 'Identifiant de lot invalide' });
			if (!isSessionActive(session)) return socket.disconnect(true);

			const room = `lot:${lotId}`;
			if (socket.rooms.has(room)) return ack?.({ ok: true });
			const request = pendingJoins.get(lotId) ?? getLot(lotId);
			pendingJoins.set(lotId, request);
			try {
				const [lot, exclusion] = await Promise.all([
					request,
					prisma.exclusion.findUnique({ where: { lotId_userId: { lotId, userId: user.id } } }),
				]);
				if (!socket.connected || !isSessionActive(session)) return socket.disconnect(true);
				if (!lot) return ack?.({ ok: false, reason: 'Lot introuvable' });
				if (exclusion) return ack?.({ ok: false, reason: 'Vous avez été exclu de cette salle.' });
				if (pendingJoins.get(lotId) !== request && !socket.rooms.has(room)) {
					return ack?.({ ok: false, reason: 'Entrée annulée' });
				}
				socket.join(room);
				sendTyping(room);
				ack?.({ ok: true });
			} catch (error) {
				console.error('Entrée dans la salle impossible', error);
				ack?.({ ok: false, reason: 'Salle indisponible' });
			} finally {
				if (pendingJoins.get(lotId) === request) pendingJoins.delete(lotId);
			}
		});

		socket.on('room:leave', (data, ack) => {
			if (ack !== undefined && typeof ack !== 'function') return;
			const lotId = data?.lotId;
			if (!validLotId(lotId)) return ack?.({ ok: false, reason: 'Identifiant de lot invalide' });
			pendingJoins.delete(lotId);
			socket.leave(`lot:${lotId}`);
			ack?.({ ok: true });
		});

		socket.on('room:exclude', async (data, ack) => {
			if (ack !== undefined && typeof ack !== 'function') return;
			if (!isSessionActive(session)) return socket.disconnect(true);
			if (user.role !== 'ADMIN') return ack?.({ ok: false, reason: 'Accès réservé aux administrateurs' });
			const { lotId, userId } = data ?? {};
			if (!validLotId(lotId) || !Number.isInteger(userId) || userId <= 0) {
				return ack?.({ ok: false, reason: 'Identifiants invalides' });
			}
			const room = `lot:${lotId}`;
			if (!socket.rooms.has(room) || roomParticipants(room).get(userId)?.role !== 'USER') {
				return ack?.({ ok: false, reason: 'Participant indisponible ou non autorisé' });
			}
			try {
				await prisma.exclusion.create({ data: { lotId, userId, excludedById: user.id } });
				for (const target of io.sockets.sockets.values()) {
					if (target.data.user?.id !== userId) continue;
					// Annuler aussi les entrées lancées avant l'enregistrement de l'exclusion.
					const pending = target.data.pendingJoins?.delete(lotId);
					if (!pending && !target.rooms.has(room)) continue;
					target.leave(room);
					target.emit('room:excluded', { lotId });
				}
				ack?.({ ok: true });
			} catch (error) {
				console.error('Exclusion impossible', error);
				ack?.({ ok: false, reason: 'Exclusion impossible' });
			}
		});

		const typing = new Map<string, NodeJS.Timeout>();
		socket.data.typing = typing;
		socket.on('chat:typing', (data) => {
			if (!isSessionActive(session)) return socket.disconnect(true);
			if (!validLotId(data?.lotId) || typeof data.active !== 'boolean') return;
			const room = `lot:${data.lotId}`;
			if (!socket.rooms.has(room)) return;
			if (!data.active) return stopTyping(room, socket.id);

			const previous = typing.get(room);
			clearTimeout(previous);
			typing.set(room, setTimeout(() => stopTyping(room, socket.id), 2000));
			if (!previous) sendTyping(room);
		});

		socket.on('chat:send', (data, ack) => {
			if (ack !== undefined && typeof ack !== 'function') return;
			if (!isSessionActive(session)) return socket.disconnect(true);
			const lotId = data?.lotId;
			if (!validLotId(lotId) || !socket.rooms.has(`lot:${lotId}`)) {
				return ack?.({ ok: false, reason: 'Vous devez rejoindre la salle du lot' });
			}
			const content = typeof data.content === 'string' ? data.content.trim() : '';
			if (!content || content.length > 500) {
				return ack?.({ ok: false, reason: 'Le message doit contenir entre 1 et 500 caractères' });
			}
			const room = `lot:${lotId}`;
			stopTyping(room, socket.id);
			const message = { lotId, username: user.username, content };
			const recipientId = data.recipientId;
			if (recipientId === undefined) {
				io.to(room).emit('chat:new', message);
				return ack?.({ ok: true });
			}
			if (!Number.isInteger(recipientId) || recipientId <= 0 || recipientId === user.id) {
				return ack?.({ ok: false, reason: 'Destinataire invalide' });
			}
			let sent = false;
			for (const socketId of io.sockets.adapter.rooms.get(room) ?? []) {
				const target = io.sockets.sockets.get(socketId);
				if (!target || target.data.user?.id !== recipientId) continue;
				if (!target.data.session || !isSessionActive(target.data.session)) continue;
				target.emit('chat:private', message);
				sent = true;
			}
			if (!sent) return ack?.({ ok: false, reason: 'Destinataire absent de la salle' });
			ack?.({ ok: true });
		});

		socket.on('bid:place', async (data, ack) => {
			if (ack !== undefined && typeof ack !== 'function') return;
			const lotId = data?.lotId;
			if (!isSessionActive(session)) return socket.disconnect(true);
			if (!validLotId(lotId) || !socket.rooms.has(`lot:${lotId}`)) {
				return ack?.({ ok: false, reason: 'Vous devez rejoindre la salle du lot' });
			}
			const result = await placeBid(lotId, user.id, Number(data.amount));
			if (!result.ok) {
				ack?.({ ok: false, reason: result.reason });
				return;
			}

			ack?.({ ok: true });
			io.to(`lot:${lotId}`).emit('bid:new', {
				lotId: result.lot.id,
				amount: result.bid.amount,
				username: user.username,
				endsAt: result.lot.endsAt,
			});
			await sendDashboard();
		});
	});
}
