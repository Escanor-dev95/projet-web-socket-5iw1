<script setup lang="ts">
	type Notification = {
		id: number;
		type: 'WON' | 'OUTBID' | 'MESSAGE';
		payload: any;
	};

	const user = useAuthUser();
	const messages = ref<{ id: number; text: string }[]>([]);
	let source: EventSource | undefined;

	function toText(notification: Notification) {
		const { payload } = notification;
		if (notification.type === 'WON') {
			return `Vous avez remporté le lot « ${payload.lotTitle} » (${(payload.finalPrice / 100).toFixed(2)} €)`;
		}
		if (notification.type === 'OUTBID') {
			return `Vous avez été surenchéri sur « ${payload.lotTitle} » (nouveau prix : ${(payload.newPrice / 100).toFixed(2)} €)`;
		}
		return 'Nouvelle notification';
	}

	onMounted(() => {
		source = new EventSource('/api/stream');
		source.addEventListener('error', () => {
			if (source?.readyState === EventSource.CLOSED) user.value = null;
		});
		source.addEventListener('notification', (e) => {
			const notification: Notification = JSON.parse(e.data);
			messages.value.push({ id: notification.id, text: toText(notification) });
			setTimeout(() => {
				messages.value = messages.value.filter((message) => message.id !== notification.id);
			}, 5000);
		});
	});

	onUnmounted(() => source?.close());
</script>

<template>
	<div class="notifications" aria-live="polite">
		<p v-for="message in messages" :key="message.id">{{ message.text }}</p>
	</div>
</template>

<style>
	.notifications {
		position: fixed;
		bottom: 1rem;
		right: 1rem;
		max-width: min(24rem, 100% - 2rem);
		overflow-wrap: anywhere;
		pointer-events: none;
	}

	.notifications p {
		background: #222;
		color: white;
		padding: 0.5rem 1rem;
	}
</style>
