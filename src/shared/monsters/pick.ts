import type { StockfishOptions } from "../bots";
import { DEFAULT_OPENING_MOVES } from "../engine";
import type { Rng, SearchOptions } from "../engine";
import { pickLine } from "./lines";
import type { Line } from "./lines";
import type { Stockfish } from "./stockfish";

// MultiPV candidates asked during the opening window: wide enough to fill the margin around the
// best line, narrow enough that a 50 000-node budget is not spread over thirty hopeless moves.
const OPENING_LINES = 8;

// `fen` is the position `moves` started from, so its move counter and side to move both count:
// black's reply on fullmove N already puts the game into fullmove N + 1.
function fullmoveOf({ fen, moves }: { fen: string; moves: readonly string[] }): number {
	const fields = fen.split(" ");
	const first = Number(fields[5]) || 1;
	const blackOffset = fields[1] === "b" ? 1 : 0;

	return first + Math.floor((moves.length + blackOffset) / 2);
}

// Shared by the play-view engine and the arena's mover so the rated policy is the one a player
// faces. Inside `search.opening` draws uniformly within `margin` of the best; outside it (or
// when off) defers to `pickLine`. Both branches draw once from `rng`.
export async function pickStockfishLine({
	stockfish,
	fen,
	moves,
	nodes,
	options,
	search,
	rng,
}: {
	stockfish: Stockfish;
	fen: string;
	moves: readonly string[];
	nodes: number;
	options: StockfishOptions;
	search: SearchOptions;
	rng: Rng;
}): Promise<Line | undefined> {
	const margin = search.opening?.margin ?? 0;
	const inWindow =
		margin > 0 &&
		fullmoveOf({ fen, moves }) <= (search.opening?.moves ?? DEFAULT_OPENING_MOVES);
	const lines = await stockfish.lines({
		fen,
		moves,
		nodes,
		lines: inWindow ? Math.max(options.lines, OPENING_LINES) : options.lines,
	});
	if (!inWindow) return pickLine({ lines, temperature: options.temperature, rng });

	const best = Math.max(...lines.map((line) => line.score));
	const inside = lines.filter((line) => line.score >= best - margin);

	return inside.length > 0
		? rng.pick(inside)
		: pickLine({ lines, temperature: options.temperature, rng });
}
