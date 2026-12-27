import type { Animal } from "./types";

export const ALIEN: Animal = {
	emoji: "👽",
	tint: "#7ac74f",
	definition: {
		id: "alien",
		search: { depth: 1, opening: { margin: 12 } },
		stockfish: { nodes: 5000, lines: 5, temperature: 83 },
		weights: {},
	},
};
