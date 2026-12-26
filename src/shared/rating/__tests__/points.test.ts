import { describe, expect, it } from "vitest";

import { toPoints } from "../points";

describe("toPoints", () => {
	it("shifts the whole scale by the given offset and keeps the measured gaps", () => {
		const points = toPoints({ ratings: { fox: -40, wolf: 260 }, shift: 40 });

		expect(points).toEqual({ fox: 0, wolf: 300 });
	});

	it("rounds to tens, and goes below zero for a bot worse than any person", () => {
		const points = toPoints({ ratings: { a: 0, b: 12, dove: -500 }, shift: 3 });

		expect(points).toEqual({ a: 0, b: 20, dove: -500 });
	});
});
