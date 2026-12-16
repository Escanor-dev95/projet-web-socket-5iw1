<script setup lang="ts">
	import type { AuthUser } from '~/composables/useAuthUser';

	const user = useAuthUser();

	await callOnce(async () => {
		user.value = await $fetch<AuthUser>('/api/auth/me', { retry: 0 }).catch(() => null);
	});
</script>

<template>
	<Notifications v-if="user" />
	<NuxtPage />
</template>
