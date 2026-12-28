import { test } from "node:test";
import { deepEqual } from "node:assert/strict";
import type { UnitStats } from "@heroacademy/rules";

import { reinforcements } from "../reinforcements.js";

/** database.xml, as far as the list reads it: each type and its picture, in the file's order. */
function database(types: [name: string, largePortrait: string][]) {
  return new Map(
    types.map(([name, largePortrait]) => [
      name,
      { name, largePortrait } as UnitStats,
    ]),
  );
}

test("reinforcements: every tile in the database's order, one entry each, however they came", () => {
  const db = database([
    ["knight", "UI/HUM-RaceStats_Knight-hd.png"],
    ["archer", "UI/HUM-RaceStats_Archer-hd.png"],
    ["potion", "UI/RaceStats_Potion-hd.png"],
  ]);
  const listed = [
    { typeName: "knight", art: "UI/HUM-RaceStats_Knight-hd.png" },
    { typeName: "archer", art: "UI/HUM-RaceStats_Archer-hd.png" },
    { typeName: "archer", art: "UI/HUM-RaceStats_Archer-hd.png" },
    { typeName: "potion", art: "UI/RaceStats_Potion-hd.png" },
  ];
  deepEqual(
    reinforcements(["potion", "archer", "knight", "archer"], db),
    listed,
  );
  // Which of them were in the rack doesn't show.
  deepEqual(
    reinforcements(["archer", "archer", "potion", "knight"], db),
    listed,
  );
});

test("reinforcements: an empty slot, a type with no picture and one the database hasn't got aren't listed", () => {
  const db = database([
    ["crystal", ""],
    ["knight", "UI/HUM-RaceStats_Knight-hd.png"],
  ]);
  deepEqual(reinforcements([null, "crystal", "knight", "nobody", null], db), [
    { typeName: "knight", art: "UI/HUM-RaceStats_Knight-hd.png" },
  ]);
  deepEqual(reinforcements([], db), []);
});
