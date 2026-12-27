import { describe, expect, it } from "vitest";

import { assertBotDefinition } from "../guard";
import type { BotDefinition } from "../types";

const VALID: BotDefinition = {
	id: "window-wolf",
	search: { depth: 2, opening: { margin: 12, moves: 8 } },
	weights: { swarm: 10 },
};

describe("assertBotDefinition on search.opening", () => {
	it("accepts an opening margin with and without moves, or omitted", () => {
		expect(() => assertBotDefinition(VALID)).not.toThrow();
		expect(() =>
			assertBotDefinition({ ...VALID, search: { depth: 1, opening: { margin: 0 } } })
		).not.toThrow();
		expect(() => assertBotDefinition({ ...VALID, search: { depth: 1 } })).not.toThrow();
	});

	it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, "12", undefined])(
		"rejects margin %s",
		(margin) => {
			expect(() =>
				assertBotDefinition({ ...VALID, search: { depth: 1, opening: { margin } } })
			).toThrow("search.opening.margin must be a finite number of at least 0");
		}
	);

	it("rejects an opening that is not an object", () => {
		expect(() =>
			assertBotDefinition({ ...VALID, search: { depth: 1, opening: 12 as never } })
		).toThrow("search.opening.margin must be a finite number of at least 0");
	});

	it.each([0, 1.5, "8"])("rejects opening.moves %s", (moves) => {
		expect(() =>
			assertBotDefinition({ ...VALID, search: { depth: 1, opening: { margin: 12, moves } } })
		).toThrow("search.opening.moves must be a whole number of at least 1");
	});
});
