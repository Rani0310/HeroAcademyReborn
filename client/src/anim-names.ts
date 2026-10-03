// Narrows the animation names database.xml gives as plain strings to the
// clips the game knows, before game-controller.ts plays one. Not to be
// confused with hit-reaction.ts's isAttackAnim, which asks whether a clip
// that's already playing is a swing.

import type { AnimName } from "./puppet-loader.js";

/** Every real `<EquipAnim>` value database.xml uses (see puppet-loader.ts's AnimName) - narrows a powerup's `equipAnim: string | null` before it's played, rather than trusting the XML's string blindly. */
const EQUIP_ANIM_NAMES = new Set<string>([
  "UpgradeWeapon",
  "UpgradeArmor",
  "UpgradeTrinket",
  "UpgradeScroll",
  "Ability",
  "DamagedUpgrade",
  "GainBloodRage",
  "Taunt",
]);

export function isEquipAnimName(name: string): name is AnimName {
  return EQUIP_ANIM_NAMES.has(name);
}

/** Every real `<AttackInfo meleeAnim="...">`/`rangedAnim="..."` value database.xml uses (see puppet-loader.ts's AnimName) - narrows `AttackSpec.meleeAnim`/`rangedAnim: string | undefined` before it's played, rather than trusting the XML's string blindly. */
const ATTACK_ANIM_NAMES = new Set<string>([
  "Attack",
  "AttackMelee",
  "AttackThrow",
]);

export function isAttackAnimName(name: string): name is AnimName {
  return ATTACK_ANIM_NAMES.has(name);
}
