// Players' avatars: the packs they come in (AvatarPacks.xml) and how one
// is shown.
//
// An avatar goes by its name in the file, its picture's ("Priestess_v1.jpg",
// under data/UI/Avatars/), which is what the games server keeps on the
// player's account. Beside each picture is a _Color companion, the parts
// that take the player's colour, as a unit's uniform has (player-colors.ts).
import { lookupString } from "./strings.js";
import { children, fetchXML, requiredChild, text } from "./xml-utils.js";

/** The avatar of a player who's picked none: the first of the first pack, which AvatarPacks.xml has always unlocked. */
export const DEFAULT_AVATAR = "Knight_v0.jpg";

/** One of AvatarPacks.xml's packs. */
export interface AvatarPack {
  /** Its inventoryID ("AVATARS_DE_SAMPLER"), which its name and descriptions go by in the string table. */
  id: string;
  name: string;
  /** What's in it, for its row in the list of packs. */
  description: string;
  /** The same at more length, for its own screen. */
  longDescription: string;
  /** Its row's picture, by its path under data/: one of the avatars, in its own colours. */
  icon: string;
  /** Its avatars' names, in the file's order. */
  avatars: string[];
}

/**
 * Loads AvatarPacks.xml's packs, in its order, worded out of the string
 * table as the original's are (AvatarPack_<inventoryID>_DisplayName and the
 * rest) and not by the file's own English, some of which is another pack's.
 */
export async function loadAvatarPacks(url: string): Promise<AvatarPack[]> {
  const root = (await fetchXML(url)).documentElement;
  return children(root, "AvatarPack").map((pack) => {
    const id = text(requiredChild(pack, "inventoryID"));
    const word = (key: string) => lookupString(`AvatarPack_${id}_${key}`);
    return {
      id,
      name: word("DisplayName"),
      description: word("Description"),
      longDescription: word("LongDescription"),
      icon: text(requiredChild(pack, "icon")),
      avatars: children(pack, "avatar").map(text),
    };
  });
}

/** An avatar's picture and its _Color companion, by their paths under data/, as the board's loader takes them (it finds the -hd ones itself). */
export function avatarArt(avatar: string | null): {
  picture: string;
  color: string;
} {
  const name = (avatar ?? DEFAULT_AVATAR).replace(/\.jpg$/, "");
  return {
    picture: `UI/Avatars/${name}.jpg`,
    color: `UI/Avatars/${name}_Color.png`,
  };
}

/** The -hd art `path` (under data/) has beside it. */
export function hdArt(path: string): string {
  return path.replace(/(\.\w+)$/, "-hd$1");
}

/**
 * Shows `avatar` in `element`, one of index.html's avatar boxes, which draw
 * whatever --avatar and --avatar-color say: the default's, unless this has
 * said otherwise.
 */
export function showAvatar(element: HTMLElement, avatar: string | null): void {
  const { picture, color } = avatarArt(avatar);
  const url = (path: string) => `url("HeroAcademySteam/data/${hdArt(path)}")`;
  element.style.setProperty("--avatar", url(picture));
  element.style.setProperty("--avatar-color", url(color));
}
