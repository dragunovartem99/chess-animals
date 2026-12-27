import { INITIAL_FEN } from "chessops/fen";
import { describe, expect, it } from "vitest";

import { legalMoves, positionFromFen } from "../../chess";
import { seedState } from "../../engine";
import { toUci } from "../../engine/uci/moves";
import { weightsFromRecord } from "../../eval";
import { loadEngine } from "../load";

const engine = await loadEngine();

const MATERIAL = weightsFromRecord({
	materialPawn: 100,
	materialKnight: 300,
	materialBishop: 300,
	materialRook: 500,
	materialQueen: 900,
	givesMate: 1,
});

function pick(fen: string, margin?: number, seed = 1, moves?: number) {
	return engine.search({
		fen,
		weights: MATERIAL,
		options: {
			depth: 1,
			quiescence: true,
			opening: margin === undefined ? undefined : { margin, moves },
		},
		rngState: seedState(seed),
	});
}

describe("search.opening.margin", () => {
	it("is off when zero or omitted and draws varied near-best moves above zero", () => {
		const best = pick(INITIAL_FEN).score;
		for (let seed = 1; seed <= 12; seed++) {
			expect(pick(INITIAL_FEN, 0, seed)).toEqual(pick(INITIAL_FEN, undefined, seed));
		}

		const varied = new Set<string>();
		const position = positionFromFen(INITIAL_FEN);
		const legal = new Set(legalMoves(position).map((move) => toUci({ position, move })));
		for (let seed = 1; seed <= 20; seed++) {
			const found = pick(INITIAL_FEN, 20, seed);
			expect(found.score).toBeGreaterThanOrEqual(best - 20);
			expect(legal.has(found.best!)).toBe(true);
			varied.add(found.best!);
		}
		expect(varied.size).toBeGreaterThan(3);
	});

	it("never plays a move outside the margin and stops after opening.moves", () => {
		// Qxe5 drops the queen to dxe5, about nine pawns behind the best capture.
		const hang = "4k3/8/3p4/4p3/8/8/8/3QK3 w - - 0 1";
		const best = pick(hang).score;
		for (let seed = 1; seed <= 20; seed++) {
			expect(pick(hang, 20, seed).score).toBeGreaterThanOrEqual(best - 20);
			expect(pick(hang, 20, seed).best).not.toBe("d1e5");
		}

		const late = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 15";
		for (let seed = 1; seed <= 5; seed++) {
			expect(pick(late, 20, seed, 10).best).toBe(pick(late, undefined, seed).best);
		}
	});
});
