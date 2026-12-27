import type { Animal } from "./types";

export const OGRE: Animal = {
	emoji: "👹",
	tint: "#8a9a3b",
	definition: {
		id: "ogre",
		search: { depth: 1, opening: { margin: 12 } },
		stockfish: { nodes: 5000, lines: 5, temperature: 55 },
		weights: {},
	},
};
