import type { GameState, Unit } from "@heroacademy/rules";
import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import {
  PuzzleEngine,
  type DialogOptions,
  type PuzzleUI,
} from "../puzzle-engine.js";
import type { PuzzleData, PuzzleScript, ScriptNode } from "../types.js";

function n(
  tag: string,
  attrs: Record<string, string> = {},
  text = "",
  body: ScriptNode[] = [],
): ScriptNode {
  return { tag, attrs, text, body };
}

/** PuzzleUI recorder. */
class RecUI implements PuzzleUI {
  dialogs: { text: string; options: DialogOptions; onClose: () => void }[] = [];
  logs: string[] = [];
  hidden = 0;
  showDialog(text: string, options: DialogOptions, onClose: () => void) {
    this.dialogs.push({ text, options, onClose });
  }
  hideDialogs() {
    this.hidden += 1;
  }
  log(m: string) {
    this.logs.push(m);
  }
}

function engine(
  script: Partial<PuzzleScript>,
  game: Partial<GameState> = {},
  ui: PuzzleUI = new RecUI(),
) {
  const data = {
    includeTeams: [],
    boardArt: null,
    preplace: [],
    premiumTiles: [],
    hand: [],
    deployZone: [],
    script: { onStart: [], ...script },
  } as PuzzleData;
  const state = {
    gameOver: null,
    koCount: 0,
    koCountByType: {},
    stompCount: 0,
    ap: 5,
    units: [],
    ...game,
  } as unknown as GameState;
  return { eng: new PuzzleEngine(state, data, ui), ui, state };
}

test("start: runs the <onStart> body", () => {
  const { eng, ui } = engine({ onStart: [n("hideAllDialogs")] });
  eng.start();
  equal((ui as RecUI).hidden, 1);
});

test("runNode: hideUI and unknown tags - unknown is logged, hideUI is silent", () => {
  const { eng, ui } = engine({});
  eng.runNode(n("hideUI"));
  eng.runNode(n("mysteryTag"));
  deepEqual((ui as RecUI).logs, [
    "(puzzle engine: unhandled tag <mysteryTag>)",
  ]);
});

test("runNode: hideUI records each named element for the renderer to skip", () => {
  const { eng } = engine({});
  eng.runNode(n("hideUI", { name: "TileChest" }));
  eng.runNode(n("hideUI", { name: "ResetButton" }));
  eng.runNode(n("hideUI")); // nameless: nothing to record, no crash
  deepEqual([...eng.hiddenUi].sort(), ["ResetButton", "TileChest"]);
});

test("runNode: showDialog with a closeTag hides dialogs and sends the tag on close", () => {
  const { eng, ui } = engine({
    namedTagHandlers: [
      { tagName: "OK1", body: [n("victory")] },
      { tagName: "OTHER", body: [n("defeat")] }, // non-matching handler
    ],
  });
  eng.runNode(n("showDialog", { closeTag: "OK1" }, "welcome"));
  const rec = ui as RecUI;
  equal(rec.dialogs[0].text, "[welcome]"); // lookupString misses -> bracketed key

  rec.dialogs[0].onClose();
  equal(rec.hidden, 1);
  ok(eng.sentTags.has("OK1"));
  deepEqual(rec.logs, ["Victory!"]); // only the matching handler ran
});

test("runNode: showDialog without a closeTag just hides on close", () => {
  const { eng, ui } = engine({});
  eng.runNode(n("showDialog", {}, "hi"));
  const rec = ui as RecUI;
  rec.dialogs[0].onClose();
  equal(rec.hidden, 1);
  equal(eng.sentTags.size, 0);
});

test("runNode: showDialog passes the script's own placement and bubble through", () => {
  const { eng, ui } = engine({});
  eng.runNode(n("showDialog", {}, "plain"));
  eng.runNode(
    n(
      "showDialog",
      {
        vAlign: "Top",
        background: "TutorialBubble02.png",
        tapToClose: "true",
      },
      "banner",
    ),
  );
  const rec = ui as RecUI;
  deepEqual(rec.dialogs[0].options, {
    vAlign: "Center",
    background: null,
    tapToClose: false,
  });
  deepEqual(rec.dialogs[1].options, {
    vAlign: "Top",
    background: "TutorialBubble02.png",
    tapToClose: true,
  });
});

test("runNode: victory and defeat set gameOver and log", () => {
  const win = engine({});
  win.eng.runNode(n("victory"));
  equal(win.state.gameOver, "victory");
  deepEqual((win.ui as RecUI).logs, ["Victory!"]);

  const lose = engine({});
  lose.eng.runNode(n("defeat"));
  equal(lose.state.gameOver, "defeat");
  deepEqual((lose.ui as RecUI).logs, ["Defeat."]);
});

test("runNode: setSection enters the named section and evaluates it", () => {
  const { eng, state } = engine({
    sections: { Win: [n("onStomp", { count: "0" }, "", [n("victory")])] },
  });
  eng.runNode(n("setSection", { name: "Win" }));
  equal(eng.activeSection, "Win");
  equal(state.gameOver, "victory"); // 0 stomps already meets threshold 0
});

test("runNode: sendTag records the tag and fires matching named handlers", () => {
  const { eng } = engine({
    namedTagHandlers: [{ tagName: "Go", body: [n("victory")] }],
  });
  eng.runNode(n("sendTag", { tagName: "Go" }));
  ok(eng.sentTags.has("Go"));
  equal(eng.game.gameOver, "victory");
});

test("runNode: hideDialog takes the current note down, same as hideAllDialogs", () => {
  const { eng, ui } = engine({});
  eng.runNode(n("hideDialog", { name: "welcome" }));
  equal((ui as RecUI).hidden, 1);
});

test("sendTag: also fires the active section's own onNamedTag handlers", () => {
  const { eng, state } = engine({
    sections: {
      GoWin: [
        n("onNamedTag", { tagName: "OK2" }, "", [n("victory")]),
        n("untilTag", { tagName: "Winning" }, "", [
          n("onNamedTag", { tagName: "Lost" }, "", [n("defeat")]),
        ]),
      ],
      Elsewhere: [n("onNamedTag", { tagName: "OK2" }, "", [n("defeat")])],
    },
  });

  // Nothing is active yet, so neither section's handlers are live.
  eng.sendTag("OK2");
  equal(state.gameOver, null);

  eng.enterSection("GoWin");
  eng.sendTag("OK2");
  equal(state.gameOver, "victory");

  // The handler inside the untilTag goes with it once its tag is sent.
  (state as { gameOver: string | null }).gameOver = null;
  eng.sendTag("Winning");
  eng.sendTag("Lost");
  equal(state.gameOver, null);
});

test("sendTag: tolerates a section that isn't in the script", () => {
  const { eng } = engine({ sections: { S: [] } });
  eng.activeSection = "Missing";
  eng.sendTag("whatever");
  ok(eng.sentTags.has("whatever"));
});

test("sendTag: tolerates a script with no namedTagHandlers", () => {
  const { eng } = engine({});
  eng.sendTag("whatever");
  ok(eng.sentTags.has("whatever"));
});

test("runNode: showArrow records what to point at, hideArrow takes it away", () => {
  const { eng } = engine({});

  eng.runNode(
    n("showArrow", { uiElement: "ResetButton", orientation: "Down" }),
  );
  deepEqual(eng.arrow, {
    uiElement: "ResetButton",
    grid: null,
    slotX: null,
    slotY: null,
    orientation: "Down",
  });

  eng.runNode(n("hideArrow"));
  equal(eng.arrow, null);

  // A board/rack arrow carries its square instead, and an orientation the
  // renderer doesn't know (or none at all) falls back to Down - the way
  // every one of the shipped puzzles' arrows points.
  eng.runNode(
    n("showArrow", {
      grid: "GameBoard",
      slotX: "7",
      slotY: "1",
      orientation: "Up",
    }),
  );
  deepEqual(eng.arrow, {
    uiElement: null,
    grid: "GameBoard",
    slotX: 7,
    slotY: 1,
    orientation: "Up",
  });

  eng.runNode(n("showArrow", { grid: "TileRack", slotX: "oops" }));
  deepEqual(eng.arrow, {
    uiElement: null,
    grid: "TileRack",
    slotX: null,
    slotY: null,
    orientation: "Down",
  });
});

test("checkSectionTriggers: bails out on game over, no active section, or unknown section", () => {
  // game over
  const over = engine(
    { sections: { S: [n("onKO", { count: "1" })] } },
    { gameOver: "victory" },
  );
  over.eng.activeSection = "S";
  over.eng.checkSectionTriggers();

  // no active section
  engine({}).eng.checkSectionTriggers();

  // active section, but script has no sections map at all
  const noMap = engine({});
  noMap.eng.activeSection = "S";
  noMap.eng.checkSectionTriggers();

  // active section, sections map present but missing this key
  const noKey = engine({ sections: { Other: [] } });
  noKey.eng.activeSection = "S";
  noKey.eng.checkSectionTriggers();

  ok(true); // reaching here without throwing is the assertion
});

/** Sets the rules' knockout tallies on `state` - what an action leaves them at. */
const knockouts = (
  state: GameState,
  koCount: number,
  koCountByType: Record<string, number> = {},
) => Object.assign(state, { koCount, koCountByType });

test("section onKO: counts the knockouts from when its section is set, and fires when it reaches its count", () => {
  const { eng, state } = engine({
    sections: { Win: [n("onKO", { count: "2" }, "", [n("victory")])] },
  });
  eng.start();
  knockouts(state, 1); // before the section: the original's is reset as it's set
  eng.checkSectionTriggers();
  eng.enterSection("Win");
  knockouts(state, 2);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "one since the section");
  knockouts(state, 3);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onKO: an undo puts its count back to before the undone action, so the knockouts still down keep counting", () => {
  const { eng, state } = engine({
    sections: { Win: [n("onKO", { count: "3" }, "", [n("victory")])] },
  });
  eng.enterSection("Win");
  knockouts(state, 1);
  eng.checkSectionTriggers();
  const beforeSecond = eng.saveCounts();
  knockouts(state, 2);
  eng.checkSectionTriggers();
  knockouts(state, 1); // the undo takes the second back
  eng.restoreCounts(beforeSecond);
  eng.checkSectionTriggers(true);
  knockouts(state, 2);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "two, the first still counted");
  // Undone to the same point again: the saved counts are its own.
  knockouts(state, 1);
  eng.restoreCounts(beforeSecond);
  eng.checkSectionTriggers(true);
  knockouts(state, 2);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "still two");
  knockouts(state, 3);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onKO: an action's knockouts each count, and a count fires once, as it's reached", () => {
  const { eng, state, ui } = engine({
    sections: { S: [n("onKO", { count: "2" }, "", [n("hideAllDialogs")])] },
  });
  eng.enterSection("S");
  knockouts(state, 3); // three at once: the count passes 2 on the way
  eng.checkSectionTriggers();
  equal((ui as RecUI).hidden, 1);
  knockouts(state, 4);
  eng.checkSectionTriggers();
  equal((ui as RecUI).hidden, 1, "not again past it");
});

test("section onKO with no count fires on every knockout, until one ends the game", () => {
  const { eng, state, ui } = engine({
    sections: { S: [n("onKO", {}, "", [n("hideAllDialogs")])] },
  });
  eng.enterSection("S");
  knockouts(state, 2);
  eng.checkSectionTriggers();
  equal((ui as RecUI).hidden, 2);

  const won = engine({ sections: { S: [n("onKO", {}, "", [n("victory")])] } });
  won.eng.enterSection("S");
  knockouts(won.state, 2);
  won.eng.checkSectionTriggers();
  deepEqual((won.ui as RecUI).logs, ["Victory!"], "once: the game's over");
});

test("section onKO: setting its section again starts its count again", () => {
  const { eng, state } = engine({
    sections: {
      S: [n("onKO", { count: "2" }, "", [n("victory")])],
      T: [],
    },
  });
  eng.enterSection("S");
  knockouts(state, 1);
  eng.checkSectionTriggers();
  eng.enterSection("T");
  eng.enterSection("S");
  knockouts(state, 2);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "one since it was set again");
});

test("section onKO: a body the board starts with is no knockout, though the rules count it", () => {
  // A sandbox's knockedOut="true" preplace, counted as the board is built
  // - after the engine is made, before it starts.
  const { eng, state } = engine({
    sections: { S: [n("onKO", { count: "1" }, "", [n("victory")])] },
  });
  knockouts(state, 2);
  eng.start();
  eng.enterSection("S");
  equal(state.gameOver, null);
  knockouts(state, 3);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onKO with a protoName: only knockouts of that type count, and the first one fires it", () => {
  // Knight Crossing's win: <onKO protoName="knight"> with no count.
  const { eng, state } = engine({
    sections: { Win: [n("onKO", { protoName: "knight" }, "", [n("victory")])] },
  });
  eng.enterSection("Win");
  const set = (koCount: number, koCountByType: Record<string, number>) =>
    Object.assign(state, { koCount, koCountByType });

  set(3, { orc: 3 });
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "three orcs down, no knight");

  set(4, { orc: 3, knight: 1 });
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onKO with a protoName and a count: that many of that type", () => {
  // challenge522: <onKO protoName="Crystal" count="2">.
  const { eng, state } = engine({
    sections: {
      Win: [
        n("onKO", { protoName: "Crystal", count: "2" }, "", [n("victory")]),
      ],
    },
  });
  eng.enterSection("Win");
  Object.assign(state, { koCount: 3, koCountByType: { Crystal: 1, orc: 2 } });
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "three down, but one crystal");
  Object.assign(state, { koCount: 4, koCountByType: { Crystal: 1, orc: 3 } });
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "an orc's knockout isn't a crystal's");
  Object.assign(state, { koCount: 4, koCountByType: { Crystal: 2, orc: 2 } });
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onKO with nothing on it fires on the first knockout of anything", () => {
  // puzzle005's tutorial: a bare <onKO>.
  const { eng, state } = engine({
    sections: { S: [n("onKO", {}, "", [n("victory")])] },
  });
  eng.enterSection("S");
  equal(state.gameOver, null);
  Object.assign(state, { koCount: 1, koCountByType: { orc: 1 } });
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onStomp: fires at its count, or on the first stomp when it has none", () => {
  const { eng, state } = engine({
    sections: {
      Three: [n("onStomp", { count: "3" }, "", [n("victory")])],
      First: [n("onStomp", {}, "", [n("defeat")])],
    },
  });
  eng.enterSection("Three");
  (state as { stompCount: number }).stompCount = 2;
  eng.checkSectionTriggers();
  equal(state.gameOver, null);
  (state as { stompCount: number }).stompCount = 3;
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
  (state as { gameOver: string | null }).gameOver = null;
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "still 3: an edge that already fired");

  (state as { stompCount: number }).stompCount = 0;
  eng.enterSection("First");
  equal(state.gameOver, null);
  (state as { stompCount: number }).stompCount = 1;
  eng.checkSectionTriggers();
  equal(state.gameOver, "defeat");
});

test("section untilTag: retires once its tag has been sent", () => {
  const { eng, ui } = engine({
    sections: {
      S: [
        n("untilTag", { tagName: "Done" }, "", [
          n("onAPRemaining", { count: "0" }, "", [n("defeat")]),
        ]),
      ],
    },
  });
  eng.enterSection("S"); // ap 5 > 0, nothing happens
  equal((ui as RecUI).logs.length, 0);

  eng.sentTags.add("Done");
  (eng.game as { ap: number }).ap = 0;
  eng.checkSectionTriggers(); // untilTag retired -> onAPRemaining not evaluated
  equal(eng.game.gameOver, null);
});

test("section untilTag: onAPRemaining fires once, onUndo only right after an undo", () => {
  const { eng, state } = engine({
    sections: {
      S: [
        n("untilTag", { tagName: "Won" }, "", [
          n("onAPRemaining", { count: "0" }, "", [n("defeat")]),
          n("onUndo", {}, "", [n("hideAllDialogs")]),
          n("somethingElse"), // exercises the "neither" branch
        ]),
      ],
    },
  });
  const rec = eng.ui as RecUI;

  eng.enterSection("S"); // ap 5: onAPRemaining condition false
  equal(state.gameOver, null);

  (state as { ap: number }).ap = 0;
  eng.checkSectionTriggers(false); // onAPRemaining fires; onUndo skipped (not justUndid)
  equal(state.gameOver, "defeat");
  equal(rec.hidden, 0);

  // an undo would revert gameOver too; mirror that so checkSectionTriggers runs
  (state as { gameOver: string | null }).gameOver = null;
  (state as { ap: number }).ap = 5; // ...and give the AP back, as a reset does
  eng.checkSectionTriggers(true); // onUndo body runs now
  equal(rec.hidden, 1);
  equal(state.gameOver, null); // onAPRemaining is back to false: not refired

  // Running out again fires it again - the note the script takes down on
  // undo is meant to come back the next time the player strands themselves.
  (state as { ap: number }).ap = 0;
  eng.checkSectionTriggers(false);
  equal(state.gameOver, "defeat");
});

// --- onUnitHealed ----------------------------------------------------------

/** A unit the heal trigger reads: its type, and its HP out of a 1000 max. */
const unitOf = (id: number, typeName: string, hp: number) =>
  ({
    id,
    typeName,
    hp,
    maxHp: 1000,
    stats: { hitpoints: 1000 },
    buffs: [],
  }) as unknown as Unit;

/**
 * An engine started on `units` with `trigger` (plus `extra`) in section
 * "Win", entered. `hp(id, value)` sets a unit's HP the way an action would.
 */
function healBoard(
  trigger: ScriptNode,
  units: Unit[],
  extra: Record<string, ScriptNode[]> = {},
) {
  const board = engine(
    { sections: { Win: [trigger], ...extra } },
    { units: units.map((u) => ({ ...u })) },
  );
  board.eng.start();
  board.eng.enterSection("Win");
  const hp = (id: number, value: number) => {
    board.state.units.find((u) => u.id === id)!.hp = value;
  };
  return { ...board, hp, rec: board.ui as RecUI };
}

test("section onUnitHealed with a count: a unit an action heals to its threshold counts, and the trigger fires on reaching the count", () => {
  // challenge512's win: <onUnitHealed count="3" threshold="1.0">.
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "3", threshold: "1.0" }, "", [n("victory")]),
    [
      unitOf(1, "archer", 500),
      unitOf(2, "knight", 500),
      unitOf(3, "cleric", 900),
    ],
  );
  hp(1, 800);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "up, but not to full: nothing");
  hp(1, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "one");
  hp(2, 1000);
  hp(3, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory", "two more in one action: three");
});

test("section onUnitHealed: a unit that's hurt, that stays as it was, or that's new since the last check isn't healed", () => {
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "1", threshold: "1.0" }, "", [n("victory")]),
    [unitOf(1, "archer", 500), unitOf(2, "knight", 1000)],
  );
  hp(1, 300);
  state.units.push(unitOf(3, "wizard", 1000)); // deployed, at full health
  eng.checkSectionTriggers();
  equal(state.gameOver, null);
  hp(1, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory", "healed from 300 to full");
});

test("section onUnitHealed with a protoName and no count: only that type counts, and every one of those heals fires it", () => {
  // challenge504's win: <onUnitHealed protoName="chieftain" threshold="1.0">.
  const { eng, rec, hp } = healBoard(
    n("onUnitHealed", { protoName: "chieftain", threshold: "1.0" }, "", [
      n("hideAllDialogs"),
    ]),
    [unitOf(1, "warrior", 700), unitOf(2, "chieftain", 850)],
  );
  hp(1, 1000);
  eng.checkSectionTriggers();
  equal(rec.hidden, 0, "a warrior isn't a chieftain");
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(rec.hidden, 1);
  hp(2, 600);
  eng.checkSectionTriggers();
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(rec.hidden, 2, "again, healed to full again");
});

test("section onUnitHealed with no threshold counts any heal", () => {
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "1" }, "", [n("victory")]),
    [unitOf(1, "archer", 500)],
  );
  hp(1, 505);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onUnitHealed counts against the max HP with what the unit carries, and a body that gets up counts from 0", () => {
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "2", threshold: "1.0" }, "", [n("victory")]),
    [
      // A helm's 1.1 max: 1000 isn't full for this knight.
      {
        ...unitOf(1, "knight", 900),
        buffs: [
          {
            spec: {
              name: "resistHelm",
              effects: [
                {
                  kind: "modifyStat",
                  stat: "maxHitpoints",
                  mode: "multiply",
                  value: 1.1,
                },
              ],
            },
            sourceUnitId: 1,
          },
        ],
      } as unknown as Unit,
      { ...unitOf(2, "archer", 0), knockedOut: true } as unknown as Unit,
    ],
  );
  hp(1, 1000);
  eng.checkSectionTriggers();
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "one: the archer, revived on full health");
  hp(1, 1100);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory", "two: the knight, full at 1100");
});

test("section onUnitHealed with a count fires at the count, not on the heals after it", () => {
  const { eng, rec, hp } = healBoard(
    n("onUnitHealed", { count: "1", threshold: "1.0" }, "", [
      n("hideAllDialogs"),
    ]),
    [unitOf(1, "archer", 500), unitOf(2, "knight", 500)],
  );
  hp(1, 1000);
  eng.checkSectionTriggers();
  equal(rec.hidden, 1);
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(rec.hidden, 1, "a second heal is past the count");
});

test("section onUnitHealed: an undo puts its count back to before the undone action, and its HP coming back isn't a heal", () => {
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "2", threshold: "1.0" }, "", [n("victory")]),
    [
      unitOf(1, "archer", 500),
      unitOf(2, "knight", 1000),
      unitOf(3, "cleric", 500),
    ],
  );
  hp(1, 1000);
  eng.checkSectionTriggers(); // one
  const beforeHit = eng.saveCounts();
  hp(2, 400); // the knight is hit...
  eng.checkSectionTriggers();
  hp(2, 1000); // ...and an undo puts it back
  eng.restoreCounts(beforeHit);
  eng.checkSectionTriggers(true);
  equal(state.gameOver, null, "the undo healed no one");
  hp(3, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory", "the archer's heal still counts: two");
});

test("section onUnitHealed: setting a section starts its count again", () => {
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "2", threshold: "1.0" }, "", [n("victory")]),
    [
      unitOf(1, "archer", 500),
      unitOf(2, "knight", 500),
      unitOf(3, "cleric", 500),
    ],
    { Elsewhere: [] },
  );
  hp(1, 1000);
  eng.checkSectionTriggers(); // one
  eng.enterSection("Elsewhere");
  eng.enterSection("Win");
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "one since it was set again");
  hp(3, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onUnitHealed: a heal before its section is set never counts", () => {
  const { eng, state } = engine(
    {
      sections: {
        Win: [
          n("onUnitHealed", { count: "1", threshold: "1.0" }, "", [
            n("victory"),
          ]),
        ],
      },
    },
    { units: [unitOf(1, "archer", 500), unitOf(2, "knight", 500)] },
  );
  eng.start();
  state.units[0]!.hp = 1000;
  eng.checkSectionTriggers(); // no section yet
  eng.enterSection("Win");
  equal(state.gameOver, null);
  state.units[1]!.hp = 1000;
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});

test("section onUnitHealed: once it wins, the rest of that action's heals don't win again", () => {
  const { eng, state, rec, hp } = healBoard(
    n("onUnitHealed", { threshold: "1.0" }, "", [n("victory")]),
    [unitOf(1, "archer", 500), unitOf(2, "knight", 500)],
  );
  hp(1, 1000);
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
  deepEqual(rec.logs, ["Victory!"]);
});

test("section onUnitHealed: a heal while the script runs a section it doesn't have never counts later", () => {
  // The tutorials' <setSection name="none"/>: a section no <section> defines.
  const { eng, state, hp } = healBoard(
    n("onUnitHealed", { count: "2", threshold: "1.0" }, "", [n("victory")]),
    [unitOf(1, "archer", 500), unitOf(2, "knight", 500), unitOf(3, "cleric", 500)],
  );
  eng.enterSection("none");
  hp(1, 1000);
  eng.checkSectionTriggers();
  eng.enterSection("Win");
  hp(2, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, null, "the knight's is the only one");
  hp(3, 1000);
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");
});
