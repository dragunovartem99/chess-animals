# METHOD.md

What this project measures and why the numbers mean anything. How the app is built lives in
[ARCHITECTURE.md](./ARCHITECTURE.md), the code conventions in [AGENTS.md](./AGENTS.md), and the
order the work lands in [PLAN.md](./PLAN.md).

## The problem

Chess ratings are calibrated for players who are trying. Below a certain point the scale stops
describing anything: a bot that moves at random and a bot that runs its king up the board are
both "very bad", and no rating list says which is worse.

Tom 7's [_Elo World_](paper.pdf) (SIGBOVIK 2019) attacks that by playing dozens of deliberately
weak or quirky players against each other — `swarm`, `huddle`, `pacifist`, `cccp`,
`min_oppt_moves`, `same_color`, `suicide_king` — plus diluted Stockfish, and rating the whole
crowd together. This project rebuilds that idea as something interactive, and takes the paper's
own stated weaknesses as its design constraints:

| The paper                                                                   | Here                                                                                               |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Elo is order-, k- and imbalance-sensitive; 19 runs × 20 passes to stabilise | Bradley-Terry maximum likelihood — order-free, converges in milliseconds                           |
| Tens of thousands of CPU hours                                              | Variance reduction bought instead of games: paired openings, common random numbers, a result cache |
| Not robust against adding a player                                          | The cache is content-addressed, so a new bot replays only its own games                            |

## One mechanism for every bot

The central design choice: **every animal in the main roster, serious or silly, is the same code
path.** A move's score is a dot product. (The monsters are Stockfish; they carry no weights, and serve as
the scale's top.)

```ts
score = dot(features(position, move), weights);
```

A personality is nothing but a weight vector. `swarm` is not a special case in the engine — it is
a positive weight on a feature that measures distance to the enemy king, with everything else at
zero. The random bot is every weight at zero, where the argmax tie-break picks uniformly. That is
what makes the roster extensible: **adding a heuristic is one registry entry and one C
function**, and adding an animal is a data file.

26 features, declared once in `shared/eval/features.ts`. That single registry drives the engine's
feature ids, the UCI options, the JSON schema for bot configs, and the
locale files.

| Measures | Count | Features                                                                                                                                                                                |
| -------- | ----: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| material |     5 | one **tunable** weight per piece — `materialPawn`, `materialKnight`, `materialBishop`, `materialRook`, `materialQueen`                                                                  |
| activity |    10 | reach, ground and good squares — `mobility`, `opponentMobility`, `centralization`, `space`, `centerControl`, `pushDepth`, `development`, `earlyQueen`, `kingActivity`, `passedPawnPush` |
| safety   |     3 | what is about to be lost, ours minus theirs — `hanging`, `offeredMaterial`, `kingDanger`                                                                                                |
| distance |     3 | where the army stands relative to a king, negated so more is nearer — `swarm`, `huddle`, `kingProximity`                                                                                |
| shape    |     2 | whole-board properties, which read the same from either seat — `sameColorSquares`, `mirrorRanks`                                                                                        |
| move     |     3 | properties of the move played — `givesMate`, `givesCheck`, `captureValue`; `givesMate` is a preference in [−1, 1], not centipawns                                                       |

`centralization` is a stand-in for a piece-square table: one number — how far the pieces stand
from the rim — instead of sixty-four per role. The lab rated per-role weights as noise and every
middlegame pawn-structure weight at or below bare material, so neither is in the registry;
`passedPawnPush` is the one piece of pawn structure kept, and only in the endgame. What each
candidate measured is in [LAB.md](./LAB.md).

The move features are why `cccp` and `pacifist` need no special casing — "prefer checks", "never
capture" are weights like any other.

## A bot says only what it is

A definition is a **base** and the animal's own idea over the top of it. `zero` is nothing,
`mate` sees a checkmate and takes it, `material` adds the classical piece values — so the Sloth
is `base: "material"` and `{ huddle: 550 }`, and the one line that is the animal is the only
line in the file. Naming a feature the base sets replaces it, so disagreeing costs one line too.

A base is frozen literal numbers, never derived from anything else: a base that tracked some other
number would silently rewrite every bot ever written on it whenever that number moved. Changing a base means changing every bot that names it; the safe move is to add another.

## Everything in centipawns

A weight is centipawns per unit of its feature, and a pawn is 100 — the currency a chess player
already thinks in. `mobility: 4` is four hundredths of a pawn per square of activity;
`swarm: 900` is a queen per king-move the army closes. A bot that wants one idea to dominate
says so with a big number on that idea, never by shrinking everything else — shrinking a pawn
makes a bot's numbers comparable to nothing a player knows.

`givesMate` is the only exception, and is a preference in [-1, 1]: what it prices is not worth a
number of pawns.

## One vector, not three

A bot is a single weight vector — no opening, middlegame and endgame sets interpolated along a
phase axis. That was tried; no animal used it, and it tripled the configuration surface.

Per-feature phase shaping inside an extractor is fine; what is ruled out is phase-paired weight
vectors. The eval context carries one `phase` scalar, and an endgame feature (`kingActivity`,
`passedPawnPush`) scales its own _value_ by it — the same kind of shaping as `swarm` being negated
on the way out — so it is still one weight per feature, one vector, one dot product.

## Why there is no sampling after the opening

Outside the opening a bot plays its argmax. Ties between equal moves are broken by a seeded shuffle
of the root, and every pairing is played over the opening set, so two deterministic bots do not
replay one game — that is where a result's variety comes from.

There is no softmax `temperature`: the one animal that used it did so only to weaken itself,
which a weight says just as well without throwing evaluation away at random.

Opening variety is one shared `search.opening: { margin: 12 }` on 30 of the 32 bots, through the default
`opening.moves` (fullmove 10). Dodo and Parrot are left off: a 12-point window draws Dodo away from
its king walk (~90% of its king moves become pawn moves in measured games), and Parrot's job is
to mirror the opponent's opening rather than vary its own. An engine animal draws uniformly among root moves **proven**
to score within 12 eval points (~0.12 pawn at classical material) of the best: each candidate is
re-searched on `(best - window, +inf)`, so a fail-low upper bound cannot pretend to be close.
A Stockfish monster draws uniformly among at least eight MultiPV lines within 12 centipawns of the
best. Outside the window an animal plays argmax and a monster returns to its own `lines` and
`temperature` — the same settings they had before the window, so variety never costs a bot strength
past move 10.

Everything random comes from one seeded xorshift128, per game. A tournament replays exactly.

## Rating

Pure functions over a win/loss/draw matrix, unit-tested against synthetic data with known ground
truth.

**Bradley-Terry MLE** — MM iterations to maximum likelihood, with a white-advantage term, a draw
parameter (Rao–Kupper), and a weak prior anchoring the mean so an undefeated bot doesn't diverge
to infinity. Order-independent and imbalance-robust, which is precisely what the paper struggled
with. Standard errors from the inverse Hessian diagonal give the confidence intervals the
scheduler needs.

**Shifted by a fixed offset** — the fit only fixes differences, so the arena adds a fixed constant
and rounds to tens. With no roster playing at a known human rating there is no external anchor to
re-fit against, and a fixed offset keeps successive runs on the same scale. The weakest animals
fall below zero.

**Smoothed along a ladder** — the monsters differ only in strength knobs set to sit evenly apart,
so their roster is a ladder. Their points come from one straight line fitted over the rung index,
weighted by each rating's precision: an animal's number draws on the games of all sixteen, and
noise can't put a cooler monster below a hotter one. The line assumes the rungs are even, so the
arena prints any animal more than 2.5 standard errors off it — a knob no longer sitting where the
ladder says. Animals stay as measured: each animal is its own idea, not a rung.

## Two rosters, overlapping

Animals are the weaker roster and the monsters the stronger, and the monsters' bottom reaches below
the animals' top (Tiger) so a player who outgrows them finds a monster already at that level. The
animal roster is never moved to fit a ladder: each animal is an idea, not a strength setting.

Inside the monsters the rungs sit evenly apart, read off a measured curve rather than an evenly
spaced knob: temperature matters in ratios, not steps. Temperature stops at zero, so the top three
monsters (Robot, Dinosaur, Dragon) play one line and differ in how many nodes they see — and that
too runs out: Stockfish past about 10 000 nodes gains nothing the arena can measure. During the
opening all sixteen draw from the shared `opening.margin` instead.

## Buying speed instead of games

The two rosters are 32 bots, rated together on every run. Four choices keep that cheap:

1. **Whole games run inside a worker.** The runner is a dev CLI: a Node `worker_threads` worker
   takes `{ white, black, openingFen, seed, plyLimit }` and returns a result — no per-move round
   trip. Pool size is `availableParallelism() − 1`.
2. **Paired openings.** Every opening is played twice with colours swapped, from ~50 curated
   balanced positions. A bot that only wins as White scores what it deserves.
3. **Common random numbers.** Two candidates are compared over the same openings with the same
   seeds, so the paired difference has a fraction of the variance of two independent
   measurements.
4. **A content-addressed cache** on the filesystem, keyed by `hash(white, black, openingId, seed)`.
   Adding a bot replays only that bot's games; editing one weight invalidates only that bot's
   rows.

On top of that, **adaptive pairing** rather than a full round robin: play the pair whose game
most reduces rating uncertainty — close ratings, wide intervals — and stop once the ordering has
held for two refits in a row.

**Where the time goes.** A Stockfish move costs ~7 ms and an animal move ~1: a full run replays only
what the cache or a rebuild invalidates. Measured and dropped:

- **Judging the stop on the smoothed order** — overlapping rosters keep swapping across roster
  lines, so it played more games, not fewer. The animals settle last.

## How we know it works

- **Unit** — every feature against hand-checked FENs, and bit for bit against a frozen corpus; the UCI codec's
  round-trips; `fitBradleyTerry` recovering known ratings from a synthetic matrix and staying
  stable under deliberately imbalanced pair counts.
- **Determinism** — the same tournament seed twice gives an identical rating table.
- **Behavioural sanity** — every animal with a positional idea outscores the Donkey; the Dove
  and the Lemming (the paper's `pacifist` and `generous`) are the ones the Donkey beats, and the Dodo edges it. **Matching the paper's ordering is the strongest signal the
  features are right**, and it is the check that would actually catch a wrong sign.
- **Performance** — `npm run engine:bench` reports the cost of each feature and a search
  signature, `npm run bench` the search through wasm; the suite holds a depth-3 pass under 20 ms.

## Designed for, not built

- **Golden games** — fixed pair + fixed seed + fixed opening → a committed PGN fixture. Any eval
  change that shifts a game shows up as a diff, the cheapest regression net for a heuristic
  engine.
- **Opening book** — a Polyglot `.bin` reader, so a bot can play book moves. The curated JSON set
  is only the arena's start positions, not a book.
- **Endgame tablebase** — `probe(fen) → { wdl, dtz, moves }`, simplest backing being lichess's
  free 7-man HTTP API with an IndexedDB cache.

## Credit

[_Elo World, a framework for benchmarking weak chess engines_](paper.pdf), Dr. Tom Murphy VII
Ph.D., SIGBOVIK 2019.
