import { test, before, afterEach } from "node:test";
import { deepEqual, equal, rejects } from "node:assert/strict";

import {
  avatarArt,
  DEFAULT_AVATAR,
  hdArt,
  loadAvatarPacks,
  showAvatar,
} from "../avatars.js";
import { loadStrings } from "../strings.js";
import { mockFetch } from "./test-utils.js";

const PACKS_URL = "HeroAcademySteam/data/AvatarPacks.xml";
const STRINGS_URL = "HeroAcademySteam/itactics/en.lproj/Localizable.strings";

let restoreFetch: (() => void) | undefined;

before(async () => {
  restoreFetch = mockFetch({
    [STRINGS_URL]: {
      body: `"AvatarPack_FREE_DisplayName" = "Free Pack";
"AvatarPack_FREE_Description" = "Two of them.";
"AvatarPack_FREE_LongDescription" = "Two of them, at length.";
`,
    },
  });
  await loadStrings(STRINGS_URL);
  restoreFetch();
});

afterEach(() => {
  restoreFetch?.();
  restoreFetch = undefined;
});

test("loadAvatarPacks: the packs and their avatars in the file's order, worded by the string table rather than the file", async () => {
  restoreFetch = mockFetch({
    [PACKS_URL]: `<AvatarPacks>
      <AvatarPack>
        <displayName>Not This</displayName>
        <longDescription>Nor this</longDescription>
        <inventoryID> FREE </inventoryID>
        <icon>UI/Avatars/Knight_v0.jpg</icon>
        <avatar>Knight_v0.jpg</avatar>
        <avatar>Cleric_v0.jpg</avatar>
      </AvatarPack>
      <AvatarPack>
        <inventoryID>ELITE</inventoryID>
        <icon>UI/Avatars/Spy_v1.jpg</icon>
        <avatar>Spy_v1.jpg</avatar>
      </AvatarPack>
    </AvatarPacks>`,
  });
  const packs = await loadAvatarPacks(PACKS_URL);
  deepEqual(packs[0], {
    id: "FREE",
    name: "Free Pack",
    description: "Two of them.",
    longDescription: "Two of them, at length.",
    icon: "UI/Avatars/Knight_v0.jpg",
    avatars: ["Knight_v0.jpg", "Cleric_v0.jpg"],
  });
  deepEqual(
    packs.map((pack) => pack.id),
    ["FREE", "ELITE"],
  );
  // A string that's missing shows, rather than being made up for.
  equal(packs[1]!.name, "[AvatarPack_ELITE_DisplayName]");
  restoreFetch();
  restoreFetch = mockFetch({ [PACKS_URL]: { status: 404 } });
  await rejects(loadAvatarPacks(PACKS_URL), /Failed to fetch/);
});

test("avatarArt: an avatar's picture and its colour companion; one not picked is the one every player starts with", () => {
  deepEqual(avatarArt("Spy_v1.jpg"), {
    picture: "UI/Avatars/Spy_v1.jpg",
    color: "UI/Avatars/Spy_v1_Color.png",
  });
  deepEqual(avatarArt(null), avatarArt(DEFAULT_AVATAR));
});

test("showAvatar: has its box draw the avatar's -hd art, in place of whatever it did", () => {
  const box = document.createElement("div");
  const drawn = () =>
    ["--avatar", "--avatar-color"].map((name) =>
      box.style.getPropertyValue(name),
    );
  showAvatar(box, "Spy_v1.jpg");
  deepEqual(drawn(), [
    'url("HeroAcademySteam/data/UI/Avatars/Spy_v1-hd.jpg")',
    'url("HeroAcademySteam/data/UI/Avatars/Spy_v1_Color-hd.png")',
  ]);
  showAvatar(box, null);
  deepEqual(drawn(), [
    'url("HeroAcademySteam/data/UI/Avatars/Knight_v0-hd.jpg")',
    'url("HeroAcademySteam/data/UI/Avatars/Knight_v0_Color-hd.png")',
  ]);
  equal(hdArt("UI/ComingSoon-RaceIcon.png"), "UI/ComingSoon-RaceIcon-hd.png");
});
