import { describe, expect, it } from "vitest";

import { assertBotDefinition } from "../guard";
import type { BotDefinition } from "../types";

const VALID: BotDefinition = {
	id: "window-wolf",
	search: { depth: 2, openingWindow: 12, openingMoves: 8 },
	weights: { swarm: 10 },
};

describe("assertBotDefinition on search opening options", () => {
	it("accepts an opening window and omitted window options", () => {
		expect(() => assertBotDefinition(VALID)).not.toThrow();
		expect(() =>
			assertBotDefinition({ ...VALID, search: { depth: 1, openingWindow: 0 } })
		).not.toThrow();
	});

	it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, "12"])(
		"rejects openingWindow %s",
		(openingWindow) => {
			expect(() =>
				assertBotDefinition({ ...VALID, search: { depth: 1, openingWindow } })
			).toThrow("search.openingWindow must be a finite number of at least 0");
		}
	);

	it.each([0, 1.5, "8"])("rejects openingMoves %s", (openingMoves) => {
		expect(() => assertBotDefinition({ ...VALID, search: { depth: 1, openingMoves } })).toThrow(
			"search.openingMoves must be a whole number of at least 1"
		);
	});
});
