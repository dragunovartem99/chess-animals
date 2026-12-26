import { MONSTERS } from "@/modules/bots/roster";
import type { Theme } from "@/shared/ui";

const MONSTER_IDS = new Set(MONSTERS.map((animal) => animal.definition.id));

// Night on the board whenever a monster sits at it, whoever picked it; otherwise the light world.
export const worldOf = (players: string[]): Theme | undefined =>
	players.some((id) => MONSTER_IDS.has(id)) ? "monsters" : undefined;
