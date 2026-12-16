import bcrypt from 'bcryptjs';
import { Router, type Request } from 'express';
import { prisma } from '../db';
import { requireAuth } from '../middleware/auth';
import { createSession, readSession, revokeSession, sessionCookie, sessionDurationMs } from '../session';

export const authRouter = Router();

function cookieOptions(req: Request) {
	return {
		httpOnly: true,
		sameSite: 'lax' as const,
		path: '/',
		secure: req.secure || req.headers.origin?.startsWith('https://') === true,
	};
}

authRouter.use((_req, res, next) => {
	res.setHeader('Cache-Control', 'no-store');
	next();
});

authRouter.post('/login', async (req, res) => {
	const { username, password } = req.body ?? {};
	if (typeof username !== 'string' || !username.trim() ||
		typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
		res.status(400).json({ error: 'Identifiants invalides' });
		return;
	}

	const account = await prisma.user.findUnique({
		where: { username: username.trim() },
		select: { id: true, username: true, role: true, passwordHash: true },
	});
	if (!account || !await bcrypt.compare(password, account.passwordHash)) {
		res.status(401).json({ error: 'Identifiants invalides' });
		return;
	}

	revokeSession(readSession(req.headers.cookie));
	const session = createSession(account.id);
	res.cookie(sessionCookie, session.id, { ...cookieOptions(req), maxAge: sessionDurationMs });
	res.json({ id: account.id, username: account.username, role: account.role });
});

authRouter.get('/me', requireAuth, (req, res) => {
	res.json(req.user);
});

authRouter.post('/logout', (req, res) => {
	revokeSession(readSession(req.headers.cookie));
	res.clearCookie(sessionCookie, cookieOptions(req));
	res.status(204).end();
});
