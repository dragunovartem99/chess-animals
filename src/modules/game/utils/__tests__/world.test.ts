import { describe, expect, it } from "vitest";

import { MONSTERS } from "@/modules/bots/roster";

import { worldOf } from "../world";

const monster = MONSTERS[0]!.definition.id;

describe("worldOf", () => {
	it("stays on the light theme with nobody from the monsters at the board", () => {
		expect(worldOf(["human", "fox"])).toBeUndefined();
	});

	it("goes into the monsters' night when a monster plays", () => {
		expect(worldOf(["human", monster])).toBe("monsters");
		expect(worldOf([monster, "fox"])).toBe("monsters");
	});
});
