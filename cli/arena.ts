import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";

import { MONSTERS, ROSTER } from "@/modules/bots/roster";
import { openings } from "@/shared/openings";
import { smoothLadder, toPoints } from "@/shared/rating";
import { createGameCache, createGamePool, runGamesCached, runTournament } from "@/shared/scheduler";

import { LAB } from "./lab";
import { renderCrossTable, renderRatingTable } from "./render";

// `npm run arena` rates all three rosters into `arena-results.json`; `--lab` / `--lab-only` add
// `cli/lab.ts`. No speed flags: fast by default, deterministic, cached in `.cache/arena`.
const labOnly = process.argv.includes("--lab-only");
const withLab = labOnly || process.argv.includes("--lab");

const write = (line: string) => process.stdout.write(`${line}\n`);
if (withLab && LAB.length === 0) write("--lab: cli/lab.ts holds no candidates");

const roster = [
	...(labOnly ? [] : [...ROSTER, ...MONSTERS].map((animal) => animal.definition)),
	...(withLab ? LAB : []),
];

// Leave a core free so the machine stays usable while the arena runs.
const jobs = Math.max(1, availableParallelism() - 1);
const cache = createGameCache({ dir: ".cache/arena" });
const POINTS_FILE = "src/modules/bots/roster/points.json";
// Offset from the last Maia-anchored fit, fixed so dropping Maia does not move everyone's points.
const POINTS_SHIFT = 24;

const started = Date.now();
const elapsed = () => Math.round((Date.now() - started) / 1000);

// Rewrite one status line between the per-round prints, throttled — the seeding round alone is
// hundreds of games and its depth-3 pairs are slow, so without this the first minutes are silent.
let lastTick = 0;
const tick = (games: number) => {
	if (Date.now() - lastTick < 1000) return;
	lastTick = Date.now();
	process.stdout.write(`\r  ${games} games  ${elapsed()}s\u001B[K`);
};

// One pool for the whole run: every pair of a round is played concurrently, so a per-call pool
// would spawn `jobs` workers per pair. This caps the process at `jobs` workers total.
const pool = createGamePool({ concurrency: jobs });
const result = await runTournament({
	bots: roster.map((definition) => ({ id: definition.id, definition })),
	openings: openings.map((opening) => ({ id: opening.id, fen: opening.fen })),
	run: (specs) =>
		runGamesCached({ specs, cache, run: (misses) => pool.run(misses) }).then(
			(cached) => cached.reports
		),
	onProgress: tick,
	onRound: ({ round, games }) =>
		write(`\rround ${round + 1}: ${games} games  (${elapsed()}s)\u001B[K`),
});
await pool.close();

write(`\n${result.games} games over ${result.rounds} rounds\n`);
write(renderRatingTable(result.rating));
write("");
write(renderCrossTable(result.crossTable));

writeFileSync("arena-results.json", `${JSON.stringify(result, null, 2)}\n`);
write("\nwrote arena-results.json");

// The site's numbers, from a run that rated the whole roster: a lab candidate is not an animal a
// player can meet, and a lab-only field skips `points.json` altogether.
if (!labOnly) {
	const measured = Object.fromEntries(
		result.rating.players
			.filter((player) => !player.id.startsWith("lab-"))
			.map((player) => [player.id, player.rating])
	);
	// Land stays as measured — each land animal is its own idea, not a rung on a knob.
	const monsters = smoothLadder({
		players: result.rating.players,
		ladder: MONSTERS.map(({ definition }) => definition.id),
	});
	const ratings = Object.assign(measured, monsters.ratings);
	for (const id of monsters.outliers) {
		write(`${id} sits off its roster's line: its knob no longer sits where the ladder says`);
	}
	writeFileSync(
		POINTS_FILE,
		`${JSON.stringify(toPoints({ ratings, shift: POINTS_SHIFT }), null, "\t")}\n`
	);
	write(`wrote ${POINTS_FILE}`);
}
