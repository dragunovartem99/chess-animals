import type { Animal } from "./types";

// Stockfish on ten times the budget of the rest: the ceiling the others are measured against.
// Pure argmax outside the opening, so only the first moves vary within a narrow margin.
export const DRAGON: Animal = {
	emoji: "🐉",
	tint: "#c0392b",
	definition: {
		id: "dragon",
		search: { depth: 1, openingWindow: 15 },
		stockfish: { nodes: 50000, lines: 1, temperature: 0 },
		weights: {},
	},
};
