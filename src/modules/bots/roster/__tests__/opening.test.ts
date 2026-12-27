import { describe, expect, it } from "vitest";

import { MONSTERS, ROSTER } from "../index";

// Dodo's king walk scores within a few points of pawn moves, and the Parrot's job is mirroring
// the opponent's opening, not choosing one: a 12-point margin breaks both.
const OFF = new Set(["dodo", "parrot"]);
const BOTS = [...ROSTER, ...MONSTERS];
const EXPECTED = Object.fromEntries(
	BOTS.map(({ definition }) => [
		definition.id,
		OFF.has(definition.id) ? undefined : { margin: 12 },
	])
);
const ACTUAL = Object.fromEntries(
	BOTS.map(({ definition }) => [definition.id, definition.search.opening])
);

describe("the shared opening window", () => {
	it("uses margin 12 and default moves on 30 of 32 bots, off on Dodo and Parrot", () => {
		expect(BOTS).toHaveLength(32);
		expect(ACTUAL).toEqual(EXPECTED);
	});
});
