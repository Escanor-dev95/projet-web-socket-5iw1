export type AuthUser = {
	id: number;
	username: string;
	role: 'USER' | 'ADMIN';
};

export function useAuthUser() {
	return useState<AuthUser | null>('auth-user', () => null);
}
