import { test } from "node:test";
import { equal } from "node:assert/strict";

import * as api from "../index.js";
import "../types.js"; // type-only module; imported so coverage accounts for it

test("index: re-exports the rules engine's public functions", () => {
  const names = [
    "inBounds",
    "createUnit",
    "continueUnitIds",
    "unitAt",
    "attackableBy",
    "attackableUnitsOf",
    "cloneState",
    "effectiveStat",
    "barrierCharges",
    "consumeBuffs",
    "consumeMoveBuffs",
    "attachTurnEndBuffs",
    "attachBuff",
    "assaultSquareCount",
    "manhattanDistance",
    "isTeleporterSquare",
    "computeMoveRange",
    "hasLineOfSight",
    "computeAttackTargets",
    "mitigate",
    "resolveDamage",
    "isBigAttack",
    "isWounded",
    "resolveAttack",
    "applyAttackResult",
    "resolveAreaCast",
    "applyAreaCastResult",
    "resolveItemHeal",
    "allyAbilityRange",
    "computeAllyAbilityTargets",
    "resolveAllyAbility",
    "applyAllyAbilityResult",
    "stompAt",
    "stompUnder",
    "bloodrageFor",
    "winnerOf",
    "soulsGained",
    "generateMoves",
    "applyMove",
    "applyMoveVerbose",
    "refillCharges",
    "expireBodies",
  ] as const;
  for (const name of names) {
    equal(typeof api[name], "function", `missing export: ${name}`);
  }
});
