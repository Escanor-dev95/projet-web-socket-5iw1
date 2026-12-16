import type { Server as HttpServer } from 'node:http';
import { Server, type DefaultEventsMap } from 'socket.io';
import { authenticate, hasSameOrigin, isSessionActive, type SessionIdentity } from './session';
import { placeBid } from './service/bid.service';
import { sendDashboard } from './service/dashboard.service';

export let io: Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, Partial<SessionIdentity>>;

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

	io.on('connection', (socket) => {
		const { session, user } = socket.data;
		if (!session || !user || !isSessionActive(session)) {
			socket.disconnect(true);
			return;
		}

		const closeSocket = () => socket.disconnect(true);
		session.connections.add(closeSocket);
		socket.once('disconnect', () => session.connections.delete(closeSocket));

		socket.on('room:join', ({ lotId }, ack) => {
			socket.join(`lot:${lotId}`);
			ack?.({ ok: true });
		});

		socket.on('room:leave', ({ lotId }) => {
			socket.leave(`lot:${lotId}`);
		});

		socket.on('bid:place', async ({ lotId, amount }, ack) => {
			const result = await placeBid(Number(lotId), user.id, Number(amount));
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
