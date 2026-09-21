<script setup lang="ts">
import { ROSTER } from "../roster";
import AnimalGrid from "./AnimalGrid.vue";
</script>

<template>
	<section class="roster">
		<header>
			<h1>{{ $t("nav.roster") }}</h1>
			<p class="lead">{{ $t("roster.lead") }}</p>
		</header>

		<AnimalGrid :animals="ROSTER" />
	</section>
</template>

<style scoped>
.roster {
	display: grid;
	gap: 1.5rem;
}

h1 {
	color: var(--color-white);
}

.lead {
	margin: 0.25rem 0 0;
	color: var(--color-neutral-lightest);
	font-size: 1.05rem;
}
</style>
