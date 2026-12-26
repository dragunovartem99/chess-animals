import { describe, expect, it } from "vitest";

import { botCost, takeCostliest } from "..";
import type { GameSpec } from "..";
import type { BotDefinition } from "../../bots";

const animal: BotDefinition = {
	id: "animal",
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
		expect(botCost(monster)).toBeGreaterThan(botCost(animal));
	});
});

describe("takeCostliest", () => {
	it("takes the dearest side's game first, the earliest among equals", () => {
		const queue = [
			{ spec: spec(animal, animal), tag: "aa" },
			{ spec: spec(monster, animal), tag: "ma" },
			{ spec: spec(animal, monster), tag: "am" },
		];
		const order = Array.from({ length: 3 }, () => takeCostliest(queue)?.tag);
		expect(order).toEqual(["ma", "am", "aa"]);
		expect(queue).toEqual([]);
	});

	it("returns nothing from an empty queue", () => {
		expect(takeCostliest([])).toBeUndefined();
	});
});
