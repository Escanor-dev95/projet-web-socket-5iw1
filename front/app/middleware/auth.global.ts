import type { AuthUser } from '~/composables/useAuthUser';

export default defineNuxtRouteMiddleware(async (to) => {
	const user = useAuthUser();
	await callOnce('auth-user', async () => {
		user.value = await $fetch<AuthUser>('/api/auth/me', { retry: 0 }).catch(() => null);
	});

	if (user.value && to.name === 'login') return navigateTo('/lots');
});
