// The Sunscour, the remake's own team: their art is made by
// re/scripts/build_sunscour.py, so nothing but these checks says it's all
// there. The rules they play by have their tests beside the original's.

import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

/** The repo's root (this file runs from client/dist/test/). */
const ROOT = decodeURIComponent(new URL("../../../", import.meta.url).pathname);
const DATA = "HeroAcademySteam/data/";
const read = (file: string) => readFileSync(`${ROOT}${file}`, "utf8");
const xml = (file: string) =>
  new DOMParser().parseFromString(read(`${DATA}${file}`), "text/xml");

const database = xml("database.xml");
const entities = [...database.querySelectorAll("database > entity")];
const named = new Map(entities.map((e) => [e.getAttribute("name")!, e]));
const ours = entities.filter((e) => e.getAttribute("name")!.startsWith("sc-"));
const text = (el: Element, tag: string) =>
  el.querySelector(`:scope > ${tag}`)?.textContent!.trim();

/** Whether `path` is there, spelled just so: a Mac finds a file whatever its case, and a Linux server doesn't. */
const listings = new Map<string, Set<string>>();
function exists(path: string): boolean {
  const slash = path.lastIndexOf("/");
  const folder = path.slice(0, slash);
  if (!listings.has(folder)) {
    listings.set(folder, new Set(readdirSync(`${ROOT}${folder}`)));
  }
  return listings.get(folder)!.has(path.slice(slash + 1));
}

/** The `-hd` twin of a picture. */
const hd = (path: string) => path.replace(/(\.\w+)$/, "-hd$1");

/** The clips a puppet names, by type. */
const clipsOf = (path: string) =>
  new Map(
    [
      ...read(`${DATA}${path}.Puppet`).matchAll(
        /<Anim type=['"]([^'"]*)['"] name=['"]([^'"]+)['"]/g,
      ),
    ].map(([, type, clip]) => [type!, clip!]),
  );

/** Every file a puppet needs: itself, the clips it names, its pictures at both sizes, and what its clips play. */
function puppetFiles(path: string): string[] {
  const file = `${path}.Puppet`;
  const source = read(`${DATA}${file}`);
  const all = (pattern: RegExp) =>
    [...source.matchAll(pattern)].map(([, name]) => name!);
  return [
    file,
    ...[...clipsOf(path).values()].map((clip) => `${clip}.PuppetAnim`),
    ...all(/textureName=['"]([^'"]+)['"]/g).flatMap((picture) =>
      picture.includes("Sunscour") ? [picture, hd(picture)] : [picture],
    ),
    ...all(/Filename=['"](sound\/[^'"]+\.mp3)['"]/g),
  ];
}

/** An `.EffectGroup`, and the puppets it plays. */
function effectFiles(path: string): string[] {
  const file = `${path}.EffectGroup`;
  return [
    file,
    ...[...read(`${DATA}${file}`).matchAll(/Filename="([^"]+)"/g)].flatMap(
      ([, puppet]) => puppetFiles(puppet!),
    ),
  ];
}

test("the Sunscour's deck is 28 tiles, each one there in database.xml with its name, class and help in the strings", () => {
  const civ = xml("civs.xml").querySelector('civ[name="sunscour"]')!;
  const tiles = [...civ.querySelectorAll("tileAllocation > tile")];
  equal(
    tiles.reduce((sum, tile) => sum + Number(tile.textContent), 0),
    28,
  );
  const strings = read(
    "HeroAcademySteam/itactics/en.lproj/Localizable.strings",
  );
  for (const tile of tiles) {
    const name = tile.getAttribute("name")!;
    ok(named.has(name), name);
    for (const what of ["DisplayName", "ShortHelp", "ClassDisplayName"]) {
      ok(strings.includes(`\n"Entity_${name}_${what}" = "`), `${name} ${what}`);
    }
  }
  for (const what of [
    "DisplayName",
    "TeamBonusTitle",
    "TeamBonusDescription",
  ]) {
    ok(strings.includes(`\n"Civ_sunscour_${what}" = "`), what);
  }
});

test("every type the Sunscour's own tags name is there, every hero of theirs glints, and each has the clips and eyes the board shows", () => {
  for (const el of ours) {
    for (const tag of [
      "Hatches",
      "DeployNear",
      "Glint",
      "OnlyType",
      "AttachProto",
    ]) {
      for (const { textContent } of el.querySelectorAll(tag)) {
        ok(named.has(textContent!.trim()), `${tag} ${textContent}`);
      }
    }
    const auto = el.querySelector("AutoAttach")?.getAttribute("attachProto");
    if (auto) ok(named.has(auto), auto);
  }
  equal(text(named.get("sc-glint")!, "EquipCategory"), "Glint");
  const heroes = ours.filter((e) => text(e, "Glint") === "sc-glint");
  equal(heroes.length, 5);
  for (const hero of heroes) {
    const puppet = text(hero, "Puppet")!;
    const clips = clipsOf(puppet);
    for (const type of [
      "Idle",
      "Move",
      "Deploy",
      "Attack",
      "Damaged",
      "KnockedOut",
      "KnockedOutIdle",
      "Revived",
      "Death",
    ]) {
      ok(clips.has(type), `${hero.getAttribute("name")} ${type}`);
    }
    ok(
      /<Replacement category=['"]Glint['"]/.test(
        read(`${DATA}${puppet}.Puppet`),
      ),
      `${puppet} burning eyes`,
    );
  }
  const wyrm = clipsOf(text(named.get("sc-wyrm")!, "Puppet")!);
  for (const type of ["Idle", "Move", "Deploy", "Attack", "Damaged", "Death"]) {
    ok(wyrm.has(type), `sc-wyrm ${type}`);
  }
  const drum = clipsOf(text(named.get("sc-drum")!, "Puppet")!);
  for (const type of ["Idle", "Deploy", "Damaged", "Death"]) {
    ok(drum.has(type), `sc-drum ${type}`);
  }
  ok(clipsOf(text(named.get("sc-siltblade")!, "Puppet")!).has("Ability"));
});

test("all the Sunscour's art, clips and sounds are there, and serve.py serves them", () => {
  equal(ours.length, 14);
  const files = new Set(
    ours.flatMap((entity) => {
      // The client only ever asks for a portrait's -hd.
      const portrait = text(entity, "Portrait");
      const puppet = text(entity, "Puppet");
      const shot = entity.querySelector("ProjectileInfo > Art")?.textContent;
      const effects = [
        ...[...entity.querySelectorAll("EffectOverride")].map(
          (el) => el.textContent!,
        ),
        text(entity, "DeployEffect"),
      ];
      return [
        ...(portrait ? [hd(portrait)] : []),
        ...[text(entity, "LargePortrait")].filter((path) => path),
        ...(puppet ? puppetFiles(puppet) : []),
        ...(shot ? [shot, hd(shot)] : []),
        ...effects.flatMap((path) => (path ? effectFiles(path) : [])),
        ...["DeploySound", "SelectSound", "PickUpSound"].flatMap(
          (tag) => text(entity, tag) ?? [],
        ),
      ] as string[];
    }),
  );
  const auras = [...xml("settings.xml").querySelectorAll("Aura")];
  const worn = new Set(
    ours.flatMap((e) => e.querySelector("BuffInfo > Aura")?.textContent ?? []),
  );
  deepEqual([...worn].sort(), ["Buried", "Glint", "Hold", "SwordGirlDebuff"]);
  for (const name of worn) {
    const aura = auras.find((el) => el.getAttribute("type") === name);
    ok(aura, name);
    for (const file of puppetFiles(text(aura!, "Effect")!)) files.add(file);
  }
  // What the board plays by name (game-controller.ts), and the menus show.
  for (const effect of ["Erupt", "SandSwirl"]) {
    for (const file of puppetFiles(`Civ/Sunscour/Effects/${effect}`)) {
      files.add(file);
    }
  }
  files.add("sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3");
  files.add("sound/DWF_Teleport_Core.mp3");
  files.add("UI/SC-Symbol-hd.png");
  files.add("UI/SC-Emblem-hd.png");
  ok(files.size > 200, String(files.size));

  const paths = [...files].map((file) => `${DATA}${file}`);
  deepEqual(
    paths.filter((path) => !exists(path)),
    [],
  );
  const run = spawnSync(
    "python3",
    [
      "-B",
      "-c",
      "import sys; sys.path.insert(0, sys.argv[1]); import serve\n" +
        "print('\\n'.join(p for p in sys.argv[2:] if not serve.is_allowed(p)))",
      ROOT,
      ...paths,
    ],
    { encoding: "utf8" },
  );
  equal(run.status, 0, run.stderr);
  equal(run.stdout.trim(), "");
});
