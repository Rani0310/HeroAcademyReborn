// Small helpers for the art a ranged attack flies or launches with -
// database.xml's `<ProjectileInfo>` art and puppets. Split out of
// game-controller.ts, whose #loadProjectileArt/#spawnProjectile use them.

import type { AnimatedPuppet, AttachmentImage } from "./puppet-loader.js";

/** A `<LaunchArt>` path naming an effect puppet (the pyro's `Civ/TF2/Effects/PyroImpact.Puppet`) as the puppet path loadAnimatedPuppet takes - without the extension; null for a plain sprite. */
export function launchPuppetPath(launchArt: string): string | null {
  return launchArt.endsWith(".Puppet")
    ? launchArt.slice(0, -".Puppet".length)
    : null;
}

/**
 * A `<Puppet>`-driven projectile's one resolved image (its first part's
 * default attachment, or that part's own `category`-matching `<Replacement>`
 * when given one - e.g. the grenade/bazooka-rocket/axe puppets each carry a
 * `<Replacement category="weapon">` on their one Part, exactly like a unit
 * puppet's held gear), for #loadProjectileArt to treat exactly like a flat
 * `<Art>` sprite - see game-controller.ts's ActiveProjectile for why going
 * through the normal bone-transform pipeline instead comes out oversized.
 * null if the puppet has no parts or the resolved attachment never loaded
 * (same "don't guess at the unknown" fallback as everywhere else art can
 * fail).
 */
export function flattenToImage(
  puppet: AnimatedPuppet,
  category?: string,
): AttachmentImage | null {
  const part = puppet.parts[0];
  if (!part) return null;
  const attachment =
    (category &&
      part.replacements.find((r) => r.category === category)?.attachment) ||
    part.defaultAttachment;
  return puppet.images.get(attachment)?.image ?? null;
}

/** #projectileTextures key for a `<Puppet>`-driven projectile's "weapon"-upgraded flattening, alongside its plain puppetPath key for the unupgraded one - see flattenToImage/#loadProjectileArt/#spawnProjectile. */
export function upgradedProjectileKey(puppetPath: string): string {
  return `${puppetPath}::weapon`;
}
