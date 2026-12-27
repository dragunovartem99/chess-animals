import type { Animal } from "./types";

export const SKELETON: Animal = {
	emoji: "💀",
	tint: "#cfcabb",
	definition: {
		id: "skeleton",
		search: { depth: 1, opening: { margin: 12 } },
		stockfish: { nodes: 5000, lines: 5, temperature: 139 },
		weights: {},
	},
};
