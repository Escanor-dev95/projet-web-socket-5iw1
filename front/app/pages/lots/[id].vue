<script setup lang="ts">
	import { io } from 'socket.io-client';

	type Lot = {
		id: number;
		title: string;
		status: 'PENDING' | 'OPEN' | 'CLOSED';
		currentPrice: number;
		endsAt: string | null;
	};

	const statusLabels: Record<string, string> = {
		PENDING: 'À venir',
		OPEN: 'En cours',
		CLOSED: 'Terminée',
	};

	const route = useRoute();
	const lotId = Number(route.params.id);
	const user = useAuthUser();

	const lot = ref<Lot>();
	const winner = ref<string | null>(null);
	const history = ref<string[]>([]);
	type Participant = { id: number; username: string; role: 'USER' | 'ADMIN' };
	const participants = ref<Participant[]>([]);
	const recipients = computed(() => participants.value.filter(p => p.id !== user.value?.id));
	const recipientId = ref<number | null>(null);
	const recipient = computed(() => recipients.value.find(p => p.id === recipientId.value));
	const unavailable = computed(() => recipientId.value !== null && !recipient.value);
	const messages = ref<{ label: string; content: string }[]>([]);
	const draft = ref('');
	const typing = ref<string[]>([]);
	const chatError = ref('');
	const sending = ref(false);
	const amount = ref<number>();
	const error = ref('');
	const now = ref(Date.now());

	try {
		lot.value = await $fetch<Lot>(`/api/lots/${lotId}`);
	} catch {
		error.value = 'Lot introuvable ou indisponible';
	}

	const socket = user.value && lot.value ? io({ transports: ['websocket'] }) : undefined;
	const joined = ref(false);
	const excluded = ref(false);

	socket?.on('connect', () => {
		error.value = '';
		socket.emit('room:join', { lotId }, (res: { ok: boolean; reason?: string }) => {
			if (excluded.value) return;
			joined.value = res.ok;
			if (!res.ok) error.value = res.reason ?? 'Accès à la salle refusé';
		});
	});
	socket?.on('disconnect', () => {
		typing.value = [];
		joined.value = false;
		participants.value = [];
		sending.value = false;
		error.value = 'Connexion à la salle interrompue';
	});
	socket?.on('connect_error', (cause) => {
		error.value = cause.message;
	});

	socket?.on('room:presence', (data: { lotId: number; participants: Participant[] }) => {
		if (data.lotId === lotId) participants.value = data.participants;
	});

	socket?.on('room:excluded', (data: { lotId: number }) => {
		if (data.lotId !== lotId) return;
		excluded.value = true;
		typing.value = [];
		joined.value = false;
		participants.value = [];
	});

	function exclude(participant: Participant) {
		if (!socket?.connected || !joined.value || user.value?.role !== 'ADMIN') return;
		if (!window.confirm(`Exclure ${participant.username} de cette salle ?`)) return;
		error.value = '';
		socket.emit('room:exclude', { lotId, userId: participant.id }, (res: { ok: boolean; reason?: string }) => {
			if (!res.ok) error.value = res.reason ?? 'Exclusion impossible';
		});
	}

	socket?.on('chat:typing', (data: { lotId: number; usernames: string[] }) => {
		if (data.lotId === lotId) typing.value = data.usernames.filter(name => name !== user.value?.username);
	});

	function setTyping(active: boolean) {
		if (socket?.connected && joined.value) socket.emit('chat:typing', { lotId, active });
	}

	socket?.on('chat:new', (message) => {
		if (message.lotId === lotId) messages.value.unshift({ label: message.username, content: message.content });
	});

	socket?.on('chat:private', (message) => {
		if (message.lotId === lotId) messages.value.unshift({ label: `Privé de ${message.username}`, content: message.content });
	});

	function sendMessage() {
		const content = draft.value.trim();
		if (!socket?.connected || !joined.value || sending.value || !content || unavailable.value) return;
		const target = recipient.value;
		sending.value = true;
		chatError.value = '';
		socket.emit('chat:send', { lotId, content, recipientId: target?.id }, (res: { ok: boolean; reason?: string }) => {
			sending.value = false;
			if (!res.ok) {
				chatError.value = res.reason ?? 'Envoi impossible';
				return;
			}
			if (target) messages.value.unshift({ label: `Privé à ${target.username}`, content });
			draft.value = '';
		});
	}

	socket?.on('bid:new', (bid) => {
		if (!lot.value) return;
		lot.value.currentPrice = bid.amount;
		lot.value.endsAt = bid.endsAt;
		history.value.unshift(`${bid.username} a enchéri ${formatPrice(bid.amount)}`);
	});

	socket?.on('lot:closed', (data) => {
		if (!lot.value) return;
		lot.value.status = 'CLOSED';
		lot.value.currentPrice = data.finalPrice;
		winner.value = data.winner;
		error.value = '';
	});

	const timer = setInterval(() => (now.value = Date.now()), 1000);

	onUnmounted(() => {
		clearInterval(timer);
		if (socket?.connected) socket.emit('room:leave', { lotId });
		socket?.disconnect();
	});

	function formatPrice(cents: number) {
		return `${(cents / 100).toFixed(2)} €`;
	}

	function placeBid() {
		if (!socket?.connected || !joined.value) return;
		error.value = '';
		const cents = Math.round((amount.value ?? 0) * 100);
		socket.emit('bid:place', { lotId, amount: cents }, (res: { ok: boolean; reason?: string }) => {
			if (res.ok) amount.value = undefined;
			else error.value = res.reason ?? 'Erreur';
		});
	}
</script>

<template>
	<template v-if="lot">
		<h1>{{ lot.title }}</h1>
		<p>{{ statusLabels[lot.status] }} · {{ formatPrice(lot.currentPrice) }}</p>
		<p v-if="lot.status === 'OPEN' && lot.endsAt">Temps restant : {{ timeLeft(lot.endsAt, now) }}</p>
		<p v-if="lot.status === 'CLOSED' && winner">Gagnant : {{ winner }}</p>

		<p v-if="lot.status === 'OPEN' && !user"><NuxtLink to="/login">Se connecter</NuxtLink> pour enchérir.</p>
		<form v-if="lot.status === 'OPEN' && user" @submit.prevent="placeBid">
			<input v-model="amount" type="number" min="0.01" step="0.01" placeholder="Votre offre (€)" required />
			<button :disabled="!joined">Enchérir</button>
		</form>

		<ul>
			<li v-for="(line, index) in history" :key="index">{{ line }}</li>
		</ul>
		<section v-if="joined">
			<h2>Participants connectés ({{ participants.length }})</h2>
			<ul>
				<li v-for="participant in participants" :key="participant.id">
					{{ participant.username }}
					<button v-if="user?.role === 'ADMIN' && participant.role === 'USER'" @click="exclude(participant)">
						Exclure
					</button>
				</li>
			</ul>
		</section>
		<section v-if="user">
			<h2>Discussion</h2>
			<form @submit.prevent="sendMessage">
				<select v-model="recipientId" aria-label="Destinataire" :disabled="!joined || sending"
					@change="setTyping(false); chatError = ''">
					<option :value="null">Tout le monde</option>
					<option v-if="unavailable" :value="recipientId" disabled>Destinataire absent</option>
					<option v-for="p in recipients" :key="p.id" :value="p.id">Privé à {{ p.username }}</option>
				</select>
				<input v-model="draft" aria-label="Message" placeholder="Votre message"
					@input="recipientId === null && setTyping(!!draft.trim())" @blur="setTyping(false)"
					maxlength="500" required :disabled="!joined" :readonly="sending" />
				<button :disabled="!joined || sending || unavailable || !draft.trim()">Envoyer</button>
				<p v-if="chatError" role="alert">{{ chatError }}</p>
				<p v-if="typing.length" role="status">
					{{ typing.join(', ') }} {{ typing.length === 1 ? 'est' : 'sont' }} en train d’écrire…
				</p>
			</form>
			<ul aria-live="polite">
				<li v-for="(message, index) in messages" :key="index">
					<strong>{{ message.label }}</strong> {{ message.content }}
				</li>
			</ul>
		</section>
	</template>
	<p v-if="excluded" role="alert">Vous avez été exclu de cette salle.</p>
	<p v-else-if="error" role="alert">{{ error }}</p>
</template>
