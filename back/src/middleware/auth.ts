import type { NextFunction, Request, Response } from 'express';
import { authenticate, type SessionIdentity } from '../session';

declare global {
	namespace Express {
		interface Request {
			user?: SessionIdentity['user'];
			session?: SessionIdentity['session'];
		}
	}
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
	const identity = await authenticate(req.headers.cookie);
	if (!identity) {
		res.status(401).json({ error: 'Non connecté' });
		return;
	}
	req.user = identity.user;
	req.session = identity.session;
	next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
	if (req.user?.role !== 'ADMIN') {
		res.status(403).json({ error: "Réservé à l'admin" });
		return;
	}
	next();
}
