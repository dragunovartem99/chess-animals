// Shifted by a fixed offset, never stretched: with no bot playing at a known human rating the
// arena has no external anchor, so a fixed shift keeps successive runs on one scale.
export function toPoints({
	ratings,
	shift,
}: {
	ratings: Record<string, number>;
	shift: number;
}): Record<string, number> {
	return Object.fromEntries(
		Object.entries(ratings).map(([id, rating]) => [id, Math.round((rating + shift) / 10) * 10])
	);
}
