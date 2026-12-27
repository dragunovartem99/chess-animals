import type { Animal } from "./types";

export const ZOMBIE: Animal = {
	emoji: "🧟",
	tint: "#6b8f4e",
	definition: {
		id: "zombie",
		search: { depth: 1, opening: { margin: 12 } },
		stockfish: { nodes: 5000, lines: 5, temperature: 99 },
		weights: {},
	},
};
