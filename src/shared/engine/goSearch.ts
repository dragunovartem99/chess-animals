import type { NormalMove } from "chessops/types";

import type { WeightVector } from "../eval";
import type { Replayed } from "./uciMoves";

// Last fullmove `opening` reaches when `moves` inside it is omitted.
export const DEFAULT_OPENING_MOVES = 10;

export type OpeningOptions = {
	// Margin below the best move (eval points / centipawns, both ~1/100 of a pawn) a candidate
	// may sit within to be drawn uniformly. 0 keeps the bot's normal pick.
	margin: number;
	// Last fullmove number `margin` applies to; defaults to `DEFAULT_OPENING_MOVES`.
	moves?: number;
};

export type SearchOptions = {
	depth: number;
	// Extend past the last ply along captures, so the search does not stop in the middle of a
	// trade and report the half of it that suits it.
	quiescence?: boolean;
	// A ceiling on how much work one move may cost. Reaching it does not corrupt the result: the
	// search plays the best move of the last depth it finished.
	nodeLimit?: number;
	// Opening variety without changing later play: draw among moves inside `margin` through
	// `moves`, then play as before (argmax for the engine, `lines`/`temperature` for a monster).
	opening?: OpeningOptions;
};

export type GoRequest = {
	game: Replayed;
	weights: WeightVector;
	search: SearchOptions;
	// Where the bot's tie-break stream stands. It crosses the call as these four words and comes
	// back advanced, so one stream runs through a whole game however many searches it takes.
	rngState: Uint32Array;
};

export type GoResult = { move?: NormalMove; score: number; rngState: Uint32Array };

// What `go` searches with — the wasm engine's, from `createWasmGoSearch`. A parameter rather than
// a call inside the UCI engine because loading the module is async and a command is not: whoever
// owns the thread loads it once and hands it in.
export type GoSearch = (request: GoRequest) => GoResult;
