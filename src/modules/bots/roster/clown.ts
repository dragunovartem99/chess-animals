import type { Animal } from "./types";

export const CLOWN: Animal = {
	emoji: "🤡",
	tint: "#d94f70",
	definition: {
		id: "clown",
		search: { depth: 1, opening: { margin: 12 } },
		stockfish: { nodes: 5000, lines: 5, temperature: 190 },
		weights: {},
	},
};
