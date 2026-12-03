<script setup lang="ts">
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
	const lots = ref<Lot[]>([]);
	const now = ref(Date.now());

	lots.value = await $fetch<Lot[]>('/api/lots');

	const timer = setInterval(() => (now.value = Date.now()), 1000);
	onUnmounted(() => clearInterval(timer));

	function formatPrice(cents: number) {
		return `${(cents / 100).toFixed(2)} €`;
	}
</script>

<template>
	<h1>Ventes</h1>

	<p v-if="lots.length === 0">Aucune vente pour l'instant.</p>

	<article v-for="lot in lots" :key="lot.id">
		<h2>
			<NuxtLink :to="{ path: `/lots/${lot.id}`, query: route.query }">{{ lot.title }}</NuxtLink>
		</h2>
		<p>{{ statusLabels[lot.status] }} · {{ formatPrice(lot.currentPrice) }}</p>
		<p v-if="lot.status === 'OPEN' && lot.endsAt">Temps restant : {{ timeLeft(lot.endsAt, now) }}</p>
	</article>
</template>
