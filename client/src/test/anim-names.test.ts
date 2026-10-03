import { test } from "node:test";
import { equal } from "node:assert/strict";

import { isAttackAnimName, isEquipAnimName } from "../anim-names.js";

// Every value database.xml actually uses for each, so dropping one breaks
// a real unit or item.
const EQUIP_ANIMS = [
  "UpgradeWeapon",
  "UpgradeArmor",
  "UpgradeTrinket",
  "UpgradeScroll",
  "Ability",
  "DamagedUpgrade",
  "GainBloodRage",
  "Taunt",
];
const ATTACK_ANIMS = ["Attack", "AttackMelee", "AttackThrow"];

test("isEquipAnimName: every <EquipAnim> database.xml uses", () => {
  for (const name of EQUIP_ANIMS) equal(isEquipAnimName(name), true, name);
});

test("isEquipAnimName: anything else, including an attack clip or a different case, isn't one", () => {
  for (const name of ["Attack", "Idle", "upgradeweapon", "UpgradeShield", ""]) {
    equal(isEquipAnimName(name), false, name);
  }
});

test("isAttackAnimName: every meleeAnim/rangedAnim database.xml uses", () => {
  for (const name of ATTACK_ANIMS) equal(isAttackAnimName(name), true, name);
});

test("isAttackAnimName: anything else isn't one - not even clips the game picks itself, like the big swing or a wraith's Consume", () => {
  for (const name of ["AttackBig", "Consume", "Ability", "attack", ""]) {
    equal(isAttackAnimName(name), false, name);
  }
});
