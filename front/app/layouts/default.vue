<script setup lang="ts">
	const user = useAuthUser();
	const pending = ref(false);
	const error = ref('');

	async function logout() {
		if (pending.value) return;
		pending.value = true;
		error.value = '';
		try {
			await $fetch('/api/auth/logout', { method: 'POST' });
			user.value = null;
			await navigateTo('/login', { replace: true });
		} catch {
			error.value = 'Déconnexion indisponible';
		} finally {
			pending.value = false;
		}
	}
</script>

<template>
	<div>
		<header>
			<div class="bar">
				<NuxtLink class="brand" to="/">Enchères en direct</NuxtLink>
				<nav aria-label="Navigation principale">
					<NuxtLink to="/lots">Ventes</NuxtLink>
					<NuxtLink v-if="user" to="/news">Actualités</NuxtLink>
					<template v-if="user?.role === 'ADMIN'">
						<NuxtLink to="/admin/lots">Gestion des lots</NuxtLink>
						<NuxtLink to="/dashboard">Tableau de bord</NuxtLink>
					</template>
				</nav>
				<div class="account">
					<template v-if="user">
						<strong>{{ user.username }}</strong>
						<button type="button" :disabled="pending" @click="logout">Se déconnecter</button>
					</template>
					<NuxtLink v-else to="/login">Se connecter</NuxtLink>
				</div>
			</div>
		</header>
		<main>
			<p v-if="error" role="alert">{{ error }}</p>
			<slot />
		</main>
	</div>
</template>

<style>
	* { box-sizing: border-box; }
	body {
		margin: 0;
		font: 1rem/1.5 system-ui, sans-serif;
		color: #182b44;
		background: #f4f6fa;
		overflow-wrap: anywhere;
	}
	header { background: #142942; color: white; }
	.bar, main { width: min(70rem, 100% - 2rem); margin: auto; }
	.bar, nav, .account {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: .75rem 1.25rem;
	}
	.bar { padding: 1rem 0; column-gap: 2rem; }
	.brand { font-size: 1.2rem; font-weight: 750; }
	.account { margin-left: auto; }
	header a { color: inherit; text-decoration: none; }
	header a:hover, nav .router-link-active {
		text-decoration: underline .15rem #78d6cd;
		text-underline-offset: .4rem;
	}
	main { padding: 2rem 0; }
	main a { color: #155998; }
	h1, h2 { margin: 0 0 1rem; line-height: 1.25; }
	h2 { font-size: 1.2rem; }
	article, form, .table-scroll {
		padding: 1.25rem;
		margin-bottom: 1rem;
		background: white;
		border: 1px solid #dce3ed;
		border-radius: .6rem;
	}
	article p { margin: .4rem 0; }
	form { display: grid; gap: 1rem; max-width: 32rem; }
	form p { margin: 0; }
	label { display: block; margin-bottom: .35rem; }
	input, textarea, button { font: inherit; border-radius: .4rem; padding: .6rem .9rem; }
	input, textarea { width: 100%; min-width: 0; border: 1px solid #899bb1; }
	button { border: 0; background: #146562; color: white; cursor: pointer; }
	header button, .account a { background: #ccf3ed; color: #123737; padding: .45rem .8rem; border-radius: .4rem; }
	button:hover { filter: brightness(.9); }
	button:disabled { opacity: .6; cursor: default; }
	[role="alert"] { color: #a32121; }
	.table-scroll { overflow-x: auto; }
	table { width: 100%; border-collapse: collapse; text-align: left; overflow-wrap: normal; }
	th, td { padding: .75rem; border-bottom: 1px solid #dce3ed; }

	@media (max-width: 62rem) {
		nav { order: 1; width: 100%; }
		.bar { column-gap: 1rem; }
		main { padding: 1.25rem 0; }
	}
</style>
