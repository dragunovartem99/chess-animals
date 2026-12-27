import { INITIAL_FEN } from "chessops/fen";
import { describe, expect, it } from "vitest";

import type { StockfishOptions } from "../../bots";
import { createRng } from "../../engine";
import type { SearchOptions } from "../../engine";
import { fakeStockfish } from "../../test-support/stockfish";
import type { Line } from "../lines";
import { pickStockfishLine } from "../pick";

const OPTIONS: StockfishOptions = { nodes: 100, lines: 1, temperature: 0 };
const LINES: Line[] = [
	{ move: "e2e4", score: 30 },
	{ move: "d2d4", score: 25 },
	{ move: "g1f3", score: 20 },
	{ move: "a2a3", score: -200 },
];

function run({
	search = { depth: 1, opening: { margin: 15 } },
	options = OPTIONS,
	fen = INITIAL_FEN,
	moves = [] as string[],
	offer = LINES,
	seed = 1,
}: {
	search?: SearchOptions;
	options?: StockfishOptions;
	fen?: string;
	moves?: string[];
	offer?: Line[];
	seed?: number;
} = {}) {
	const { stockfish, asked } = fakeStockfish(offer);
	const rng = createRng(seed);

	return pickStockfishLine({
		stockfish,
		fen,
		moves,
		nodes: options.nodes,
		options,
		search,
		rng,
	}).then((line) => ({ line, asked, state: rng.state() }));
}

describe("pickStockfishLine inside search.opening.margin", () => {
	it("draws uniformly among lines inside the margin and asks for wide MultiPV", async () => {
		const found = await Promise.all(Array.from({ length: 60 }, (_, seed) => run({ seed })));

		expect(found.every((pick) => pick.line?.move !== "a2a3")).toBe(true);
		expect([...new Set(found.map((pick) => pick.line!.move))].toSorted()).toEqual([
			"d2d4",
			"e2e4",
			"g1f3",
		]);
		expect(found[0]?.asked[0]?.lines).toBe(8);
	});

	it("caps the MultiPV request at options.lines when wider and replays a seed", async () => {
		const warm = await run({ options: { ...OPTIONS, lines: 20 }, seed: 2 });
		const first = await run({ seed: 7 });
		const again = await run({ seed: 7 });
		const expected = createRng(7);

		expected.float();
		expect(warm.asked[0]?.lines).toBe(20);
		expect(first.line).toEqual(again.line);
		expect(first.state).toEqual(expected.state());
	});
});

const linesOf = async (fen: string, moves: string[], search?: SearchOptions) =>
	(await run({ fen, moves, search })).asked[0]?.lines;

describe("pickStockfishLine outside and around the window", () => {
	it("keeps options.lines and temperature when off, advancing rng once", async () => {
		const found = await run({ search: { depth: 1 } });
		const expected = createRng(1);

		expected.float();
		expect(found.asked).toEqual([{ fen: INITIAL_FEN, moves: [], nodes: 100, lines: 1 }]);
		expect(found.line).toEqual(LINES[0]);
		expect(found.state).toEqual(expected.state());
	});

	it("stops at opening.moves counted from the FEN and side to move, defaulting to 10", async () => {
		const move10 = INITIAL_FEN.replace(/ 1$/u, " 10");
		const black10 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 10";
		expect(await linesOf(move10, ["e2e4"])).toBe(8);
		expect(await linesOf(move10, ["e2e4", "e7e5"])).toBe(1);
		expect(await linesOf(black10, ["e7e5"])).toBe(1);
		expect(await linesOf(move10, [], { depth: 1, opening: { margin: 15, moves: 3 } })).toBe(1);
	});

	it("falls back cleanly when Stockfish offers nothing, and tolerates a bare FEN", async () => {
		expect((await run({ offer: [] })).line).toBeUndefined();
		const bare = INITIAL_FEN.split(" ").slice(0, 5).join(" ");

		expect((await run({ fen: bare })).asked[0]?.lines).toBe(8);
	});
});
