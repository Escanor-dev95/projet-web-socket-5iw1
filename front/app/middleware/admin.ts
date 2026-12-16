export default defineNuxtRouteMiddleware(() => {
	const user = useAuthUser();
	if (!user.value) return navigateTo('/login');
	if (user.value.role !== 'ADMIN') return navigateTo('/lots');
});
