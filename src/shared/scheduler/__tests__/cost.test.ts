import { describe, expect, it } from "vitest";

import { botCost, takeCostliest } from "..";
import type { GameSpec } from "..";
import type { BotDefinition } from "../../bots";

const land: BotDefinition = {
	id: "land",
	search: { depth: 3, quiescence: true },
	weights: {},
};
const monster: BotDefinition = {
	id: "monster",
	search: { depth: 1 },
	weights: {},
	stockfish: { nodes: 5000, lines: 5, temperature: 50 },
};
const spec = (white: BotDefinition, black: BotDefinition): GameSpec => ({
	white,
	black,
	openingFen: "fen",
	seed: 1,
	plyLimit: 10,
});

describe("botCost", () => {
	it("orders stockfish over the engine at any depth", () => {
		expect(botCost(monster)).toBeGreaterThan(botCost(land));
	});
});

describe("takeCostliest", () => {
	it("takes the dearest side's game first, the earliest among equals", () => {
		const queue = [
			{ spec: spec(land, land), tag: "ll" },
			{ spec: spec(monster, land), tag: "ml" },
			{ spec: spec(land, monster), tag: "lm" },
		];
		const order = Array.from({ length: 3 }, () => takeCostliest(queue)?.tag);
		expect(order).toEqual(["ml", "lm", "ll"]);
		expect(queue).toEqual([]);
	});

	it("returns nothing from an empty queue", () => {
		expect(takeCostliest([])).toBeUndefined();
	});
});
