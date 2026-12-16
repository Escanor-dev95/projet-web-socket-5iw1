<script setup lang="ts">
	import type { AuthUser } from '~/composables/useAuthUser';

	const user = useAuthUser();
	const username = ref('');
	const password = ref('');
	const pending = ref(false);
	const error = ref('');

	async function login() {
		if (pending.value) return;
		pending.value = true;
		error.value = '';
		try {
			const response = await $fetch.raw<AuthUser>('/api/auth/login', {
				method: 'POST',
				body: { username: username.value, password: password.value },
				ignoreResponseError: true,
			});
			if (!response.ok || !response._data) {
				error.value = [400, 401].includes(response.status) ? 'Identifiants invalides' : 'Connexion indisponible';
				return;
			}
			user.value = response._data;
			password.value = '';
			await navigateTo('/lots', { replace: true });
		} catch {
			error.value = 'Connexion indisponible';
		} finally {
			pending.value = false;
		}
	}
</script>

<template>
	<h1>Connexion</h1>
	<form @submit.prevent="login">
		<p>
			<label for="username">Pseudo</label>
			<input id="username" v-model="username" autocomplete="username" required />
		</p>
		<p>
			<label for="password">Mot de passe</label>
			<input id="password" v-model="password" type="password" autocomplete="current-password" required />
		</p>
		<button :disabled="pending">Se connecter</button>
	</form>
	<p v-if="error" role="alert">{{ error }}</p>
</template>
