import type { GameState } from "@heroacademy/rules";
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
    sections: { Win: [n("onKO", { count: "0" }, "", [n("victory")])] },
  });
  eng.runNode(n("setSection", { name: "Win" }));
  equal(eng.activeSection, "Win");
  equal(state.gameOver, "victory"); // 0 KOs already meets threshold 0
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

test("section onKO: fires its body once when koCount reaches the threshold", () => {
  const { eng, state } = engine({
    sections: { Win: [n("onKO", { count: "2" }, "", [n("victory")])] },
  });
  eng.enterSection("Win");
  equal(state.gameOver, null); // 0 KOs, threshold 2

  (state as { koCount: number }).koCount = 2;
  eng.checkSectionTriggers();
  equal(state.gameOver, "victory");

  (state as { gameOver: string | null }).gameOver = null;
  eng.checkSectionTriggers(); // still 2 KOs: an edge that already fired
  equal(state.gameOver, null);

  // ...but an undo that puts the KO count back under the threshold re-arms
  // it, so winning again wins again.
  (state as { koCount: number }).koCount = 1;
  eng.checkSectionTriggers();
  equal(state.gameOver, null);
  (state as { koCount: number }).koCount = 2;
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
