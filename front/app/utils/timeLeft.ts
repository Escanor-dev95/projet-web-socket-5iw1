export function timeLeft(endsAt: string, now: number) {
	const seconds = Math.max(0, Math.floor((new Date(endsAt).getTime() - now) / 1000));
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	const secs = String(seconds % 60).padStart(2, '0');
	if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${secs}`;
	return `${minutes}:${secs}`;
}
