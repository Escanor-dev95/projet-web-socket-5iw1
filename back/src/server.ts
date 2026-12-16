import path from 'node:path';
import express from 'express';
import { lotRouter } from './route/lot.route';
import { restoreTimers } from './service/lot.service';
import { newsRouter } from './route/news.route';
import { streamRouter } from './route/stream.route';
import { authRouter } from './route/auth.route';
import { initSocket } from './socket';
import { hasSameOrigin } from './session';

const app = express();
app.use('/api', (req, res, next) => {
	if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !hasSameOrigin(req.headers)) {
		res.status(403).json({ error: 'Origine refusée' });
		return;
	}
	next();
});
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/lots', lotRouter);
app.use('/api/stream', streamRouter);
app.use('/api/news', newsRouter);

app.use('/api', (_req, res) => {
	res.status(404).json({ error: 'Route inconnue' });
});

app.use(express.static('public'));
app.use((_req, res) => {
	res.sendFile(path.resolve('public/index.html'));
});

const server = app.listen(3000, async () => {
	console.log('Serveur démarré');
	const count = await restoreTimers();
	console.log(`${count} lot(s) ouvert(s) reprogrammé(s)`);
});

initSocket(server);
