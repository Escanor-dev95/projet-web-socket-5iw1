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

	socket?.on('connect', () => {
		error.value = '';
		socket.emit('room:join', { lotId }, (res: { ok: boolean; reason?: string }) => {
			joined.value = res.ok;
			if (!res.ok) error.value = res.reason ?? 'Accès à la salle refusé';
		});
	});
	socket?.on('disconnect', () => {
		joined.value = false;
		error.value = 'Connexion à la salle interrompue';
	});
	socket?.on('connect_error', (cause) => {
		error.value = cause.message;
	});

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
	</template>
	<p v-if="error" role="alert">{{ error }}</p>
</template>
