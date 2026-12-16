<script setup lang="ts">
	const user = useAuthUser();
</script>

<template>
	<Notifications v-if="user" />
	<NuxtLayout>
		<NuxtPage />
	</NuxtLayout>
</template>
