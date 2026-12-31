import type { Color } from "chessops/types";

import { createRng } from "../engine";
import type { Rng } from "../engine";
import { pickRemark } from "./pick";
import { react, remember } from "./react";
import type { Heard, Spoken } from "./react";
import type { Remark } from "./remark";

// One remark as said: which of the bot's lines it was, not its text, so it is read out in whatever
// language the page is in now rather than the one it was said in. `key` counts up across the
// whole talk so a list can key on it.
export type Line = Spoken & { key: number; id: string; index: number };

// A bot's lines for a remark.
export type LinesFor = (request: { id: string; remark: Remark }) => readonly string[];

// Enough to follow the last exchange: the panel is a fixed box, and older remarks drop off its
// top rather than push the move list down.
export const KEPT = 2;

// How often one line may come up in a game: once, and never a repeat within a game. Once every
// line of a remark is spent, the bot says nothing to it for the rest of the game.
export const MAX_SAID = 1;

// Which of a bot's lines it says for a remark: never one it has already said `MAX_SAID` times
// this game, and never the one it said for that remark last (which keeps a new game from opening
// with the hello it ended the last one on).
function lineFor({
	id,
	remark,
	linesFor,
	lastLine,
	timesSaid,
	rng,
}: Spoken & {
	id: string;
	linesFor: LinesFor;
	lastLine: Map<string, number>;
	timesSaid: Map<string, number>;
	rng: Rng;
}) {
	const key = `${id}.${remark}`;
	const lines = linesFor({ id, remark });
	const fresh = lines.filter((_, index) => (timesSaid.get(`${key}.${index}`) ?? 0) < MAX_SAID);
	const last = lastLine.get(key);
	const lastText = last === undefined ? undefined : lines[last];
	const text = pickRemark({ lines: fresh, last: lastText, rng });
	if (text === undefined) return undefined;

	const index = lines.indexOf(text);
	lastLine.set(key, index);
	timesSaid.set(`${key}.${index}`, (timesSaid.get(`${key}.${index}`) ?? 0) + 1);
	return index;
}

type Players = { players: Record<Color, string> };

type Hearing = Players &
	Heard & {
		bots: readonly Color[];
	};

// Each bot's last line per remark is kept across games, so a bot never opens two games with the
// same hello. Lines are tracked by index, since a clip is found by its index.
export function createConversation({ linesFor, seed }: { linesFor: LinesFor; seed: () => string }) {
	let rng: Rng = createRng(seed());
	let last: number | undefined;
	let transcript: Line[] = [];
	let said = 0;
	let timesSaid = new Map<string, number>();
	const lastLine = new Map<string, number>();

	// The lines the bots actually say to `spoken`, kept in the transcript.
	function utter({ spoken, players }: Players & { spoken: Spoken[] }): Line[] {
		const lines = spoken.flatMap((one): Line[] => {
			const id = players[one.color];
			const index = lineFor({ ...one, id, linesFor, lastLine, timesSaid, rng });
			return index === undefined ? [] : [{ ...one, key: (said += 1), id, index }];
		});
		transcript = [...transcript, ...lines].slice(-KEPT);

		return lines;
	}

	return {
		// A new game: a fresh stream, nothing heard, a clean slate and every line fresh again, but
		// the same memory of what was said last.
		begin() {
			rng = createRng(seed());
			timesSaid = new Map();
			last = undefined;
			transcript = [];
		},
		// Has the bots say what they want to, in order, and gives back the last few remarks.
		say({ spoken, players }: Players & { spoken: Spoken[] }): Line[] {
			utter({ spoken, players });

			return transcript;
		},
		// Has the bots say what they want to about the move just played, and gives back the last
		// few remarks.
		hear({ ply, facts, bots, players }: Hearing): Line[] {
			const spoken = react({ ply, facts, bots, last });
			last = remember({ last, said: utter({ spoken, players }), ply });

			return transcript;
		},
	};
}
