<script setup lang="ts">
	definePageMeta({ middleware: 'admin' });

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

	const user = useAuthUser();

	const lots = ref<Lot[]>([]);
	const title = ref('');
	const price = ref<number>();
	const durationMin = ref<number>();
	const error = ref('');
	const now = ref(Date.now());

	if (user.value?.role === 'ADMIN') lots.value = await $fetch<Lot[]>('/api/lots');

	const timer = setInterval(() => (now.value = Date.now()), 1000);
	onUnmounted(() => clearInterval(timer));

	async function create() {
		error.value = '';
		try {
			const lot = await $fetch<Lot>('/api/lots', {
				method: 'POST',
				body: {
					title: title.value,
					startingPrice: Math.round((price.value ?? 0) * 100),
					durationSec: Math.round((durationMin.value ?? 0) * 60),
				},
			});
			lots.value.unshift(lot);
			title.value = '';
			price.value = undefined;
			durationMin.value = undefined;
		} catch (e: any) {
			error.value = e.data?.error ?? 'Erreur';
		}
	}

	async function open(lot: Lot) {
		error.value = '';
		try {
			const opened = await $fetch<Lot>(`/api/lots/${lot.id}/open`, { method: 'POST' });
			lot.status = opened.status;
			lot.endsAt = opened.endsAt;
		} catch (e: any) {
			error.value = e.data?.error ?? 'Erreur';
		}
	}
</script>

<template>
	<h1>Gestion des lots</h1>

	<p v-if="!user"><NuxtLink to="/login">Se connecter</NuxtLink> pour gérer les lots.</p>
	<p v-else-if="user.role !== 'ADMIN'">Réservé à l’admin.</p>
	<template v-else>
		<form @submit.prevent="create">
			<input v-model="title" placeholder="Titre" required />
			<input v-model="price" type="number" min="0.01" step="0.01" placeholder="Prix de départ (€)" required />
			<input v-model="durationMin" type="number" min="1" step="1" placeholder="Durée (minutes)" required />
			<button>Créer le lot</button>
		</form>
		<p v-if="error">{{ error }}</p>

		<article v-for="lot in lots" :key="lot.id">
			<h2>{{ lot.title }}</h2>
			<p>{{ statusLabels[lot.status] }} · {{ (lot.currentPrice / 100).toFixed(2) }} €</p>
			<p v-if="lot.status === 'OPEN' && lot.endsAt">Temps restant : {{ timeLeft(lot.endsAt, now) }}</p>
			<button v-if="lot.status === 'PENDING'" @click="open(lot)">Ouvrir la vente</button>
		</article>
	</template>
</template>
