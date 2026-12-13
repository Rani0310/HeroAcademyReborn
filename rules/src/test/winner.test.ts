import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { winnerOf, type Standing } from "../winner.js";

type TestUnit = {
  id: number;
  player: number;
  typeName: string;
  hp: number;
  knockedOut: boolean;
};

/** Each side's two crystals (ids 1-4, in the pool) and a knight apiece. */
function board(): TestUnit[] {
  return [
    { id: 1, player: 0, typeName: "MediumCrystal", hp: 200, knockedOut: false },
    { id: 2, player: 0, typeName: "MediumCrystal", hp: 200, knockedOut: false },
    { id: 3, player: 1, typeName: "MediumCrystal", hp: 200, knockedOut: false },
    { id: 4, player: 1, typeName: "MediumCrystal", hp: 200, knockedOut: false },
    { id: 5, player: 0, typeName: "knight", hp: 1000, knockedOut: false },
    { id: 6, player: 1, typeName: "knight", hp: 1000, knockedOut: false },
  ];
}

const POOL = new Set([1, 2, 3, 4]);
const HEROES = new Set(["knight", "archer"]);

/** The standing of `units` on turn `turn`, neither side holding a unit unless `holding` says. */
function standing(
  units: TestUnit[],
  over: Partial<Standing<TestUnit>> = {},
): Standing<TestUnit> {
  return {
    units,
    inPool: (unit) => POOL.has(unit.id),
    holding: [false, false],
    turn: 5,
    keepsPlayerInGame: (type) => HEROES.has(type),
    useVictoryHealthPool: true,
    ...over,
  };
}

const without = (units: TestUnit[], ...ids: number[]) =>
  units.filter((unit) => !ids.includes(unit.id));

test("winnerOf: nobody's won while both sides have crystals and units", () => {
  equal(winnerOf(standing(board())), null);
});

test("winnerOf: a side whose crystals are all gone has lost, by its crystals - from the first turn", () => {
  for (const turn of [1, 2]) {
    deepEqual(winnerOf(standing(without(board(), 3, 4), { turn })), {
      winner: 0,
      by: "crystals",
    });
    deepEqual(winnerOf(standing(without(board(), 1, 2), { turn })), {
      winner: 1,
      by: "crystals",
    });
  }
});

test("winnerOf: a side's pool is its crystals' HP added up - one crystal gone isn't the pool gone; one at 0 HP left on the board is", () => {
  equal(winnerOf(standing(without(board(), 3))), null);
  const units = without(board(), 3);
  units.find((unit) => unit.id === 4)!.hp = 0;
  deepEqual(winnerOf(standing(units)), { winner: 0, by: "crystals" });
});

test("winnerOf: only the pool's units count toward it - a side with no crystals left has lost, whatever else it has standing", () => {
  const units = without(board(), 3, 4);
  units.push({
    id: 7,
    player: 1,
    typeName: "MediumCrystal",
    hp: 500,
    knockedOut: false,
  });
  deepEqual(winnerOf(standing(units)), { winner: 0, by: "crystals" });
});

test("winnerOf: both pools gone at once - the last side looked at (seat 1) loses its crystals last, so seat 0 wins", () => {
  deepEqual(winnerOf(standing(without(board(), 1, 2, 3, 4))), {
    winner: 0,
    by: "crystals",
  });
});

test("winnerOf: from the second turn, a side with no unit standing and none held is out of units - and has lost", () => {
  deepEqual(winnerOf(standing(without(board(), 6), { turn: 2 })), {
    winner: 0,
    by: "units",
  });
  deepEqual(winnerOf(standing(without(board(), 5), { turn: 2 })), {
    winner: 1,
    by: "units",
  });
});

test("winnerOf: on the match's first turn, nobody's out of units", () => {
  equal(winnerOf(standing(without(board(), 6), { turn: 1 })), null);
});

test("winnerOf: a unit held in the rack or chest keeps its side in", () => {
  equal(
    winnerOf(standing(without(board(), 6), { holding: [false, true] })),
    null,
  );
  deepEqual(
    winnerOf(standing(without(board(), 6), { holding: [true, false] })),
    { winner: 0, by: "units" },
  );
});

test("winnerOf: a knocked-out hero, or a unit that doesn't keep its side in, doesn't count as standing", () => {
  const knockedOut = board();
  Object.assign(
    knockedOut.find((unit) => unit.id === 6)!,
    {
      hp: 0,
      knockedOut: true,
    },
  );
  deepEqual(winnerOf(standing(knockedOut)), { winner: 0, by: "units" });

  const building = without(board(), 6);
  building.push({
    id: 8,
    player: 1,
    typeName: "tf2-Sentry",
    hp: 300,
    knockedOut: false,
  });
  deepEqual(winnerOf(standing(building)), { winner: 0, by: "units" });
  // An archer is a hero too.
  building.push({
    id: 9,
    player: 1,
    typeName: "archer",
    hp: 800,
    knockedOut: false,
  });
  equal(winnerOf(standing(building)), null);
});

test("winnerOf: both sides out of units at once - nobody's won", () => {
  equal(winnerOf(standing(without(board(), 5, 6))), null);
});

test("winnerOf: crystals are looked at first - a side out of units whose opponent's crystals are gone has still won", () => {
  deepEqual(winnerOf(standing(without(board(), 5, 3, 4))), {
    winner: 0,
    by: "crystals",
  });
});

test("winnerOf: with useVictoryHealthPool off, nobody ever wins", () => {
  equal(
    winnerOf(
      standing(without(board(), 3, 4, 6), { useVictoryHealthPool: false }),
    ),
    null,
  );
});
