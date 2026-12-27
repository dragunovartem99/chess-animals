#include <stdbool.h>
#include <stdint.h>

#include "draw.h"
#include "eval.h"
#include "move.h"
#include "movegen.h"
#include "node.h"
#include "position.h"
#include "rng.h"
#include "search.h"

typedef struct {
	Move move;
	double score;
} Candidate;

// Fixed lower bound, open upper end: with beta infinite a move either comes back with its exact
// score above `floor` or fails low, proving it is worth no more than `floor`. So a kept candidate
// is certified inside the window — unlike reusing a pass's null-window score, which is only an
// upper bound on a move that may be much worse (a hanging queen would slip through a naive window).
static bool reaches_floor(Search *search, Position *pos, Move move, int depth, double floor,
                          double *score) {
	Played played = played_move(pos, move);
	Undo undo;
	position_make(pos, move, &undo);
	Node child = {.played = &played, .ply = 1};
	double found = search_child(search, pos, child, depth - 1, floor, __builtin_inf(), true);
	position_unmake(pos, move, &undo);
	*score = found;
	return found > floor;
}

SearchResult search_opening_window(Search *search, Position *pos, const Move *moves, int count,
                                   SearchResult best, int depth, Rng *rng) {
	const double floor = best.score - search->opening_window;
	Candidate candidates[MAX_MOVES];
	int kept = 0;
	candidates[kept++] = (Candidate){.move = best.best, .score = best.score};

	search->nodes++;
	history_push(search->history, pos->hash);
	for (int index = 0; index < count; index++) {
		if (moves[index] == best.best) {
			continue;
		}
		if (exhausted(search)) {
			break;
		}
		double score = 0;
		bool inside = reaches_floor(search, pos, moves[index], depth, floor, &score);
		if (search->aborted) {
			break;
		}
		if (inside) {
			candidates[kept++] = (Candidate){.move = moves[index], .score = score};
		}
	}
	history_pop(search->history);

	if (search->aborted) {
		return best;
	}
	uint32_t pick = rng_int(rng, (uint32_t)kept);
	return (SearchResult){.best = candidates[pick].move, .score = candidates[pick].score};
}
