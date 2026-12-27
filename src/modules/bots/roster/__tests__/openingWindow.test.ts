import { describe, expect, it } from "vitest";

import { MONSTERS, ROSTER } from "../index";

// Dodo's king walk scores within a few points of pawn moves, and the Parrot's job is mirroring
// the opponent's opening, not choosing one: a 12-point window breaks both.
const OFF = new Set(["dodo", "parrot"]);
const BOTS = [...ROSTER, ...MONSTERS];
const EXPECTED = Object.fromEntries(
	BOTS.map(({ definition }) => [definition.id, OFF.has(definition.id) ? undefined : 12])
);
const WINDOWS = Object.fromEntries(
	BOTS.map(({ definition }) => [definition.id, definition.search.openingWindow])
);
const MOVES = Object.fromEntries(
	BOTS.map(({ definition }) => [definition.id, definition.search.openingMoves])
);
const DEFAULT_MOVES = Object.fromEntries(BOTS.map(({ definition }) => [definition.id, undefined]));

describe("the shared opening window", () => {
	it("is 12 on 30 of the 32 bots and off on Dodo and Parrot", () => {
		expect(BOTS).toHaveLength(32);
		expect(WINDOWS).toEqual(EXPECTED);
	});

	it("uses the default openingMoves everywhere", () => {
		expect(MOVES).toEqual(DEFAULT_MOVES);
	});
});
