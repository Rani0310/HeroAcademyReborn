// Plays a puppet clip's <Tag Type="PlaySound" Filename="sound/..."> cues -
// see game-controller.ts's #triggerSounds and puppet-loader.ts's
// crossedSoundTags. Filenames are asset-root-relative, same ASSET_ROOT as
// puppet-loader.ts's textures/clips.
const ASSET_ROOT = "HeroAcademySteam/data";

/**
 * Fire-and-forget: a fresh Audio() per call rather than a pool or a single
 * reused element (home.ts's menu-select pattern), so two units' sounds
 * overlapping on the same frame - or the same unit's clip crossing the same
 * tag twice in a row - don't cut each other off. Playback failure (autoplay
 * policy, a mixer-cue filename with no real file, a decode error) is
 * swallowed rather than surfaced - these are cosmetic sound effects, never
 * worth erroring the game over.
 */
export function playSound(filename: string): void {
  new Audio(`${ASSET_ROOT}/${filename}`).play().catch(() => {});
}
