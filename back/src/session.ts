import { randomBytes } from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import type { Role } from '@prisma/client';
import { prisma } from './db';

export const sessionCookie = 'wtr_session';
export const sessionDurationMs = 8 * 60 * 60 * 1000;

type Session = {
	id: string;
	userId: number;
	expiresAt: number;
	timer: NodeJS.Timeout;
	connections: Set<() => void>;
};

export type SessionIdentity = {
	session: Session;
	user: { id: number; username: string; role: Role };
};

const sessions = new Map<string, Session>();

export function readSession(cookie: string | undefined) {
	const entry = cookie?.split(';').map((part) => part.trim())
		.find((part) => part.startsWith(`${sessionCookie}=`));
	return entry ? sessions.get(entry.slice(sessionCookie.length + 1)) : undefined;
}

export function createSession(userId: number) {
	const id = randomBytes(32).toString('hex');
	const session: Session = {
		id,
		userId,
		expiresAt: Date.now() + sessionDurationMs,
		timer: setTimeout(() => revokeSession(session), sessionDurationMs).unref(),
		connections: new Set(),
	};
	sessions.set(id, session);
	return session;
}

export function revokeSession(session: Session | undefined) {
	if (!session || !sessions.delete(session.id)) return;
	clearTimeout(session.timer);
	for (const close of session.connections) close();
	session.connections.clear();
}

export function isSessionActive(session: Session) {
	return sessions.has(session.id) && Date.now() < session.expiresAt;
}

export async function authenticate(cookie: string | undefined): Promise<SessionIdentity | null> {
	const session = readSession(cookie);
	if (!session || !isSessionActive(session)) return null;

	const user = await prisma.user.findUnique({
		where: { id: session.userId },
		select: { id: true, username: true, role: true },
	});

	return user && isSessionActive(session) ? { session, user } : null;
}

export function hasSameOrigin(headers: IncomingHttpHeaders) {
	if (headers.origin === undefined) return true;
	const origin = URL.parse(headers.origin);
	return Boolean(origin && (origin.protocol === 'http:' || origin.protocol === 'https:')
		&& origin.host === headers.host?.toLowerCase());
}
