import type { Animal } from "./types";

export const GHOST: Animal = {
	emoji: "👻",
	tint: "#b8c2d6",
	definition: {
		id: "ghost",
		search: { depth: 1, opening: { margin: 12 } },
		stockfish: { nodes: 5000, lines: 5, temperature: 33 },
		weights: {},
	},
};
