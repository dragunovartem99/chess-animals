<script setup lang="ts">
import { ChessBoard as PackageBoard } from "@dragunovartem99/vue-chessground";
import type { BoardMove } from "@dragunovartem99/vue-chessground";
import type { Color, Key } from "@lichess-org/chessground/types";
import { chessgroundDests } from "chessops/compat";
import type { Role } from "chessops/types";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import { positionFromFen } from "@/shared/chess";

const {
	fen,
	orientation,
	playable,
	lastMove,
	loading = false,
} = defineProps<{
	fen: string;
	orientation?: Color;
	playable?: Color[];
	lastMove?: [Key, Key];
	loading?: boolean;
}>();

const emit = defineEmits<{ move: [move: { from: Key; to: Key; promotion?: Role }] }>();

const { t } = useI18n();
const dests = computed(() => chessgroundDests(positionFromFen(fen)));
const labels = computed(() =>
	Object.fromEntries(["queen", "rook", "bishop", "knight"].map((r) => [r, t(`board.piece.${r}`)]))
);

function onMove(move: BoardMove) {
	emit("move", move);
}
</script>

<template>
	<PackageBoard
		:fen="fen"
		:dests="dests"
		:orientation="orientation"
		:playable="playable"
		:last-move="lastMove"
		:loading="loading"
		:promotion-label="t('board.promotion')"
		:promotion-labels="labels"
		@move="onMove"
	/>
</template>
