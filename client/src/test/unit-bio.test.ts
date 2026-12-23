import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import {
  BIO_CENTRE_Y_FRACTION,
  BIO_DOUBLE_TAP_POINTS,
  BIO_DOUBLE_TAP_SECONDS,
  BIO_PICK_POINTS,
  bioPose,
  bioTone,
  heldBioTopLeft,
  unitBioContent,
  wrapBioText,
  fitBioFontSize,
  bioLabelBox,
} from "../unit-bio.js";
import type { BioFacts, BioMotion } from "../unit-bio.js";

/** A wizard, as database.xml has one: nothing's changed its stats. */
function facts(over: Partial<BioFacts> = {}): BioFacts {
  return {
    name: "Wizard",
    className: "Caster",
    help: "Powerful spellcaster",
    damageWord: "Magical",
    magical: true,
    rangeWord: "Range:",
    hp: 800,
    maxHp: 800,
    baseMaxHp: 800,
    power: 200,
    basePower: 200,
    defense: 0,
    baseDefense: 0,
    resist: 10,
    baseResist: 10,
    maxRange: 2,
    baseMaxRange: 2,
    bonusRange: 0,
    moveRange: 2,
    baseMoveRange: 2,
    ...over,
  };
}

function near(actual: number, expected: number): void {
  equal(
    Math.abs(actual - expected) < 1e-9,
    true,
    `${actual} is not ${expected}`,
  );
}

test("the gesture's numbers are the binaries'", () => {
  equal(BIO_DOUBLE_TAP_SECONDS, 0.4);
  equal(BIO_DOUBLE_TAP_POINTS, 15);
  equal(BIO_PICK_POINTS, 40);
  near(BIO_CENTRE_Y_FRACTION, 0.45);
});

test("a stat shows green above its type's own value and red below it", () => {
  equal(bioTone(300, 200), "up");
  equal(bioTone(200, 200), "plain");
  equal(bioTone(100, 200), "down");
});

test("a hero's card has every row, at the builder's own heights", () => {
  const card = unitBioContent(facts());
  equal(card.name, "Wizard");
  equal(card.className, "Caster");
  equal(card.help, "Powerful spellcaster");
  equal(card.hp, "800/");
  deepEqual(card.maxHp, { text: "800", tone: "plain" });
  equal(card.fill, 1);
  deepEqual(card.attack, {
    y: 87,
    value: { text: "200 Magical", tone: "plain" },
    magical: true,
  });
  equal(card.defenseY, 107);
  deepEqual(card.defense, { text: "0%", tone: "plain" });
  deepEqual(card.resist, { text: "10%", tone: "plain" });
  deepEqual(card.ranges, {
    y: 137,
    word: "Range:",
    attack: { count: 2, label: { text: "2", tone: "plain" } },
    move: { count: 2, label: { text: "2", tone: "plain" } },
  });
  equal(card.footerY, 157);
});

test("the attack row names the damage in the given word, and its icon follows the type", () => {
  const card = unitBioContent(
    facts({ damageWord: "Physical", magical: false }),
  );
  equal(card.attack!.value.text, "200 Physical");
  equal(card.attack!.magical, false);
});

test("what's changed a stat shows in its row's tone", () => {
  const raised = unitBioContent(
    facts({
      maxHp: 900,
      power: 300,
      defense: 20,
      resist: 30,
      maxRange: 3,
      moveRange: 4,
    }),
  );
  equal(raised.maxHp.tone, "up");
  equal(raised.attack!.value.tone, "up");
  equal(raised.defense.tone, "up");
  equal(raised.resist.tone, "up");
  equal(raised.ranges!.attack.label.tone, "up");
  equal(raised.ranges!.move.label.tone, "up");

  const lowered = unitBioContent(
    facts({
      maxHp: 700,
      power: 100,
      defense: -20,
      resist: 0,
      maxRange: 1,
      moveRange: 1,
    }),
  );
  equal(lowered.maxHp.tone, "down");
  equal(lowered.attack!.value.tone, "down");
  equal(lowered.defense.tone, "down");
  equal(lowered.defense.text, "-20%");
  equal(lowered.resist.tone, "down");
  equal(lowered.ranges!.attack.label.tone, "down");
  equal(lowered.ranges!.move.label.tone, "down");
});

test("the bar's as full as the unit's HP, and empty with no HP to have", () => {
  equal(unitBioContent(facts({ hp: 200 })).fill, 0.25);
  equal(unitBioContent(facts({ hp: 0 })).fill, 0);
  equal(unitBioContent(facts({ hp: 0, maxHp: 0 })).fill, 0);
});

test("a unit with no attack leaves its row out, and the others move up", () => {
  const card = unitBioContent(facts({ power: 0, basePower: 0 }));
  equal(card.attack, null);
  equal(card.defenseY, 87);
  equal(card.ranges!.y, 117);
  equal(card.footerY, 137);
});

test("Power reduced to nothing keeps its row, and so does one a buff alone gives", () => {
  equal(unitBioContent(facts({ power: 0 })).attack!.value.text, "0 Magical");
  equal(
    unitBioContent(facts({ basePower: 0 })).attack!.value.text,
    "200 Magical",
  );
});

test("Power with no reach has no attack row", () => {
  equal(unitBioContent(facts({ maxRange: 0 })).attack, null);
});

test("a crystal, with no attack and no way of moving, has neither the attack row nor the range rows", () => {
  const card = unitBioContent(
    facts({
      power: 0,
      basePower: 0,
      maxRange: 0,
      baseMaxRange: 0,
      moveRange: 0,
      baseMoveRange: 0,
    }),
  );
  equal(card.attack, null);
  equal(card.ranges, null);
  equal(card.defenseY, 87);
  equal(card.footerY, 107);
});

test("the range rows show for a unit that can only attack, or only move", () => {
  const rooted = unitBioContent(facts({ moveRange: 0, baseMoveRange: 0 }));
  equal(rooted.ranges!.attack.count, 2);
  equal(rooted.ranges!.move.count, 0);
  deepEqual(rooted.ranges!.move.label, { text: "0", tone: "plain" });

  const harmless = unitBioContent(facts({ maxRange: 0, baseMaxRange: 0 }));
  equal(harmless.ranges!.attack.count, 0);
  equal(harmless.ranges!.move.count, 2);
});

test("a stat its type doesn't have isn't enough to bring the range rows back", () => {
  const card = unitBioContent(
    facts({ baseMaxRange: 0, baseMoveRange: 0, moveRange: 2, maxRange: 2 }),
  );
  equal(card.ranges, null);
});

test("the bonus range counts in the attack row's squares and number, but doesn't tone it", () => {
  const sniper = unitBioContent(
    facts({ maxRange: 2, baseMaxRange: 2, bonusRange: 7 }),
  );
  equal(sniper.ranges!.attack.count, 9);
  deepEqual(sniper.ranges!.attack.label, { text: "9", tone: "plain" });
});

test("a bonus range alone can't make up an attack row", () => {
  const card = unitBioContent(
    facts({ power: 200, maxRange: 0, baseMaxRange: 0, bonusRange: 7 }),
  );
  equal(card.attack, null);
});

test("text wraps at spaces to fit, each word whole", () => {
  const widthOf = (line: string) => line.length;
  deepEqual(wrapBioText("one two three four", widthOf, 8), [
    "one two",
    "three",
    "four",
  ]);
  deepEqual(wrapBioText("exact fit", widthOf, 9), ["exact fit"]);
  deepEqual(wrapBioText("unbreakableword ok", widthOf, 4), [
    "unbreakableword",
    "ok",
  ]);
  deepEqual(wrapBioText("one\ntwo three", widthOf, 20), ["one", "two three"]);
  deepEqual(wrapBioText("", widthOf, 8), [""]);
});

/** A touch's card, flying from (100, 200) to (500, 400), that started at time 1000. */
function flyIn(over: Partial<BioMotion> = {}): BioMotion {
  return {
    held: false,
    from: { x: 100, y: 200 },
    to: { x: 500, y: 400 },
    startMs: 1000,
    closeMs: null,
    closeFromScale: 1,
    ...over,
  };
}

test("the touch's card flies in over 0.15s, easing out at rate 2: half size and clear to full size and solid", () => {
  deepEqual(bioPose(flyIn(), 1000), { x: 100, y: 200, scale: 0.5, opacity: 0 });
  const quarter = bioPose(flyIn(), 1000 + 150 / 4)!;
  near(quarter.x, 300);
  near(quarter.y, 300);
  near(quarter.scale, 0.75);
  near(quarter.opacity, 0.5);
  deepEqual(bioPose(flyIn(), 1150), { x: 500, y: 400, scale: 1, opacity: 1 });
  deepEqual(bioPose(flyIn(), 9000), { x: 500, y: 400, scale: 1, opacity: 1 });
});

test("the touch's card goes down to 0.9 over 0.15s, fading out in the first 0.1s, then it's gone", () => {
  const closing = flyIn({ closeMs: 2000 });
  deepEqual(bioPose(closing, 2000), { x: 500, y: 400, scale: 1, opacity: 1 });
  const mid = bioPose(closing, 2050)!;
  near(mid.scale, 1 - 0.1 / 3);
  near(mid.opacity, 0.5);
  const faded = bioPose(closing, 2100)!;
  near(faded.opacity, 0);
  const late = bioPose(closing, 2125)!;
  equal(late.opacity, 0, "it doesn't come back");
  near(late.scale, 1 - 0.1 * (125 / 150));
  equal(bioPose(closing, 2150), null);
  equal(bioPose(closing, 9000), null);
});

test("a card told to go while still flying in keeps flying, from the size it had", () => {
  const pose = bioPose(flyIn({ closeMs: 1075, closeFromScale: 0.8 }), 1075)!;
  near(pose.x, 100 + 400 * Math.SQRT1_2);
  equal(pose.scale, 0.8);
  equal(pose.opacity, 1);
});

test("the desktop's card is just there, and fades away over 0.1s", () => {
  const held = flyIn({ held: true });
  deepEqual(bioPose(held, 1000), { x: 500, y: 400, scale: 1, opacity: 1 });
  deepEqual(bioPose(held, 5000), { x: 500, y: 400, scale: 1, opacity: 1 });
  const going = flyIn({ held: true, closeMs: 5000 });
  deepEqual(bioPose(going, 5000), { x: 500, y: 400, scale: 1, opacity: 1 });
  near(bioPose(going, 5050)!.opacity, 0.5);
  equal(bioPose(going, 5100), null);
});

/** heldBioTopLeft on the board's own 960x720, for a 418x441 card and 2 pixels a point. */
const heldAt = (x: number, y: number) =>
  heldBioTopLeft({ x, y }, { w: 418, h: 441 }, { w: 960, h: 720 }, 2);

test("the desktop's card hangs 15pt down and right of its piece", () => {
  deepEqual(heldAt(100, 100), { x: 130, y: 130 });
});

test("off the right edge it's pushed in flush with it", () => {
  deepEqual(heldAt(600, 100), { x: 542, y: 130 });
});

test("off the bottom it rests on it", () => {
  deepEqual(heldAt(100, 600), { x: 130, y: 279 });
});

test("exactly filling the screen to the right or the bottom isn't over the edge", () => {
  // Either way the corner lands in the same place on that side, so it shows
  // in what the other side does: with both over, the card flips to the left.
  deepEqual(heldAt(512, 600), { x: 542, y: 279 }, "the right edge, exactly");
  deepEqual(heldAt(513, 600), { x: 65, y: 279 }, "a pixel over");
  deepEqual(heldAt(700, 249), { x: 542, y: 279 }, "the bottom, exactly");
  deepEqual(heldAt(700, 250), { x: 252, y: 279 }, "a pixel over");
});

test("wherever its piece is on the board, the desktop's whole card is on screen", () => {
  for (let x = 0; x <= 960; x += 6) {
    for (let y = 0; y <= 720; y += 6) {
      const corner = heldAt(x, y);
      const where = `a piece at (${x}, ${y}) puts it at (${corner.x}, ${corner.y})`;
      equal(corner.x >= 0, true, where);
      equal(corner.y >= 0, true, where);
      equal(corner.x + 418 <= 960, true, where);
      equal(corner.y + 441 <= 720, true, where);
    }
  }
});

test("off both, it goes to the piece's left and rests on the bottom", () => {
  deepEqual(heldAt(700, 600), { x: 252, y: 279 });
});

/** The font's own metrics: 0.75 up and 0.25 down, each letter half its size wide. */
const blambot = (size: number) => ({
  widthOf: (line: string) => line.length * size * 0.5,
  ascent: size * 0.75,
  descent: size * 0.25,
});

test("fitBioFontSize: a size comes down a pixel at a time until its line, each part rounded up, clears the box", () => {
  const box = { w: 1000, h: 50.2 };
  // 52: 39 + 13. 51: 39 + 13. 50: 38 + 13. 49: 37 + 13, the first to clear it.
  equal(fitBioFontSize("Runemetal", 52, 24, box, blambot), 49);
  equal(fitBioFontSize("Runemetal", 52, 24, { w: 1000, h: 50 }, blambot), 49);
  equal(fitBioFontSize("Runemetal", 52, 24, { w: 1000, h: 49.9 }, blambot), 48);
  equal(fitBioFontSize("Runemetal", 52, 24, { w: 1000, h: 52 }, blambot), 52);
});

test("fitBioFontSize: a size that already fits stays", () => {
  equal(fitBioFontSize("Spell", 28, 16, { w: 283, h: 34.8 }, blambot), 28);
});

test("fitBioFontSize: text too wide for its line wraps, and has to come down until it fits again", () => {
  // 20 letters a half-size wide: 28 is the first to keep them to one line.
  // Above that they wrap to two, and two lines don't fit until about 25.
  const text = "Very Long Title Here";
  equal(fitBioFontSize(text, 52, 24, { w: 282, h: 50 }, blambot), 28);
});

test("fitBioFontSize: a word too long for its box counts for every line it'd fill", () => {
  const word = "x".repeat(12);
  // 6 a letter: 72 wide in a 30-wide box is three lines of 20.
  const measure = () => ({
    widthOf: (line: string) => line.length * 6,
    ascent: 16,
    descent: 4,
  });
  equal(fitBioFontSize(word, 40, 10, { w: 30, h: 60 }, measure), 40);
  equal(fitBioFontSize(word, 40, 10, { w: 30, h: 59 }, measure), 10);
});

test("fitBioFontSize: nothing fits, it stops at the floor", () => {
  equal(fitBioFontSize("Runemetal", 52, 24, { w: 1000, h: 5 }, blambot), 24);
});

test("bioLabelBox: a label's box less its shadow's offset each way, whichever way the shadow falls", () => {
  deepEqual(bioLabelBox(284, 52, { x: 1.8, y: 1.8 }), { w: 282.2, h: 50.2 });
  deepEqual(bioLabelBox(100, 40, { x: -1, y: -2 }), { w: 99, h: 38 });
});
