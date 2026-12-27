#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#include "draw.h"
#include "evaluate.h"
#include "feature_ids.h"
#include "harness.h"
#include "move.h"
#include "position.h"
#include "rng.h"
#include "search.h"

static History history;
static Search search;

static const float *material(void) {
	static float weights[FEATURE_COUNT];
	for (int slot = 0; slot < FEATURE_COUNT; slot++) {
		weights[slot] = 0;
	}
	weights[FEATURE_MATERIAL_PAWN] = 100;
	weights[FEATURE_MATERIAL_KNIGHT] = 300;
	weights[FEATURE_MATERIAL_BISHOP] = 300;
	weights[FEATURE_MATERIAL_ROOK] = 500;
	weights[FEATURE_MATERIAL_QUEEN] = 900;
	weights[FEATURE_GIVES_MATE] = 1;
	return weights;
}

static SearchResult run(const char *fen, double margin, uint32_t opening_moves, uint64_t node_limit,
                        uint32_t seed, Rng *rng_out) {
	Position pos;
	if (!position_from_fen(&pos, fen)) {
		return (SearchResult){.best = MOVE_NONE, .score = 0};
	}
	history.length = 0;
	search_init(&search, (SearchConfig){.weights = material(),
	                                    .history = &history,
	                                    .quiescence = true,
	                                    .node_limit = node_limit,
	                                    .opening_margin = margin,
	                                    .opening_moves = opening_moves});
	Rng rng = rng_seed(seed);
	SearchResult result = search_root(&search, &pos, 1, &rng);
	if (rng_out != NULL) {
		*rng_out = rng;
	}
	return result;
}

TEST(opening_margin_draws_varied_moves_and_replays_by_seed) {
	const char *start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
	double best = run(start, 0, 10, 0, 1, NULL).score;
	Move picked[30];
	int distinct = 0;

	for (uint32_t seed = 1; seed <= 30; seed++) {
		Rng first_rng = {.words = {0}};
		Rng second_rng = {.words = {0}};
		SearchResult one = run(start, 20, 10, 0, seed, &first_rng);
		SearchResult two = run(start, 20, 10, 0, seed, &second_rng);

		CHECK(one.best == two.best && one.score == two.score);
		CHECK(first_rng.words[0] == second_rng.words[0] &&
		      first_rng.words[3] == second_rng.words[3]);
		CHECK(one.score >= best - 20);

		bool seen = false;
		for (int index = 0; index < distinct; index++) {
			seen = seen || picked[index] == one.best;
		}
		if (!seen) {
			picked[distinct++] = one.best;
		}
	}
	CHECK(distinct > 3);
}

TEST(opening_margin_never_takes_a_blunder_or_misses_mate) {
	// Qxe5 takes a pawn and loses the queen to dxe5; a safe move scores 0 with material alone.
	const char *hang = "4k3/8/3p4/4p3/8/8/8/3QK3 w - - 0 1";
	Move loose = MOVE_NONE;
	CHECK(move_from_uci("d1e5", &loose));
	double best = run(hang, 0, 10, 0, 1, NULL).score;
	CHECK(best == 800);

	for (uint32_t seed = 1; seed <= 30; seed++) {
		SearchResult found = run(hang, 20, 10, 0, seed, NULL);
		CHECK(found.best != loose && found.score >= best - 20);
	}

	// Mate in one is worth far more than any margin.
	SearchResult mate = run("6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", 5000, 10, 0, 7, NULL);
	CHECK(mate.score == (double)(MATE_SCORE - 1));
}

TEST(opening_margin_stops_after_opening_moves_and_backs_off_on_abort) {
	const char *start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
	const char *late = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 15";
	for (uint32_t seed = 1; seed <= 5; seed++) {
		CHECK(run(late, 20, 10, 0, seed, NULL).best == run(late, 0, 10, 0, seed, NULL).best);
	}

	// A limit that lets the pass finish but not the candidate sweep returns the pass's best.
	Position pos;
	CHECK(position_from_fen(&pos, start));
	history.length = 0;
	search_init(&search,
	            (SearchConfig){.weights = material(), .history = &history, .quiescence = true});
	Rng rng = rng_seed(3);
	SearchResult plain = search_root(&search, &pos, 1, &rng);
	uint64_t pass_nodes = search.nodes;

	SearchResult capped = run(start, 20, 10, pass_nodes + 4, 3, NULL);
	CHECK(search.aborted);
	CHECK(capped.best == plain.best && capped.score == plain.score);
}
