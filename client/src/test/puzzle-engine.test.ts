import type { GameState } from "@heroacademy/rules";
import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import { PuzzleEngine, type PuzzleUI } from "../puzzle-engine.js";
import type { PuzzleData, PuzzleScript, ScriptNode } from "../types.js";

function n(
  tag: string,
  attrs: Record<string, string> = {},
  text = "",
  body: ScriptNode[] = [],
): ScriptNode {
  return { tag, attrs, text, body };
}

/** Full PuzzleUI recorder. */
class RecUI implements PuzzleUI {
  dialogs: { text: string; onClose: () => void }[] = [];
  logs: string[] = [];
  hidden = 0;
  arrows: Record<string, string>[] = [];
  arrowsHidden = 0;
  showDialog(text: string, onClose: () => void) {
    this.dialogs.push({ text, onClose });
  }
  hideDialogs() {
    this.hidden += 1;
  }
  log(m: string) {
    this.logs.push(m);
  }
  showArrow(a: Record<string, string>) {
    this.arrows.push(a);
  }
  hideArrow() {
    this.arrowsHidden += 1;
  }
}

/** Only the three required methods - no showArrow / hideArrow. */
class MinimalUI implements PuzzleUI {
  logs: string[] = [];
  showDialog() {}
  hideDialogs() {}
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

test("sendTag: tolerates a script with no namedTagHandlers", () => {
  const { eng } = engine({});
  eng.sendTag("whatever");
  ok(eng.sentTags.has("whatever"));
});

test("runNode: showArrow / hideArrow are optional on the UI", () => {
  const full = engine({});
  full.eng.runNode(n("showArrow", { uiElement: "ResetButton" }));
  full.eng.runNode(n("hideArrow"));
  deepEqual((full.ui as RecUI).arrows, [{ uiElement: "ResetButton" }]);
  equal((full.ui as RecUI).arrowsHidden, 1);

  const minimal = engine({}, {}, new MinimalUI());
  minimal.eng.runNode(n("showArrow", {})); // must not throw
  minimal.eng.runNode(n("hideArrow"));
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
  eng.checkSectionTriggers(); // one-shot: must not refire
  equal(state.gameOver, null);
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
  eng.checkSectionTriggers(true); // onUndo body runs now; onAPRemaining is one-shot
  equal(rec.hidden, 1);
});
