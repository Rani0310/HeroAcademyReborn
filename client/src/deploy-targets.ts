import { inBounds, manhattanDistance, maxHpOf } from "@heroacademy/rules";
import type { GameState, Unit, UnitStats } from "@heroacademy/rules";
import type { PowerupInfo } from "./types.js";

// Where a dock item can be played: which board tiles light up while it's
// readied, and which unit a drop on one of them lands on. Ported from the
// original's own checks, which its action dispatcher (FUN_00444720) picks by
// the item's type - see re/README.md "Where dock items can be played":
//
// - A spell cast on the board (inferno, arealeech, typhoon, the TF2 bomb
//   cart, the dragon) goes anywhere: FUN_004458e0 accepts every tile for it.
// - A power aimed at a unit (the Pulverizer, the TF2 respawn token) goes
//   through FUN_004458e0's unit rules: the right side, not a crystal unless
//   its DeployInfo allows one, and standing or knocked out as it requires.
// - Gear and buffs go through the equip check FUN_0044b7d0 and its slot
//   check FUN_0044b8d0 (see canEquip).

/**
 * Whether dock item `name` (`item`), played by `player`, can go on `unit`.
 * `powerups` is every dock item's info, to tell what the unit already
 * carries (an equipped item is a buff named after its dock item).
 */
export function canPlayItemOn(
  unit: Unit,
  name: string,
  item: PowerupInfo,
  player: number,
  powerups: ReadonlyMap<string, PowerupInfo>,
): boolean {
  if (item.kind === "power") return canAimPowerAt(unit, item, player);
  return canEquip(unit, name, item, player, powerups);
}

/** FUN_004458e0's rules for a power aimed at a unit. */
function canAimPowerAt(unit: Unit, item: PowerupInfo, player: number): boolean {
  if (item.deployRelation === "ally" && unit.player !== player) return false;
  if (item.deployRelation === "enemy" && unit.player === player) return false;
  if (unit.stats.victoryUnit && !item.deployCrystals) return false;
  if (item.deployTargetState === "alive") return !unit.knockedOut;
  if (item.deployTargetState === "dead") return unit.knockedOut;
  return true;
}

/**
 * FUN_0044b7d0 and FUN_0044b8d0: gear or a buff can go on a unit whose type
 * is equippable (or when the item overrides that); on your own side for an
 * ally item, and then only below full HP if it's `deployDamaged` (the
 * potion); on the other side for an enemy one (the TF2 jarate). The unit
 * mustn't already carry this same item or - for gear - another piece of the
 * same `equipCategory`, unless the item `equipsOverExisting` or the unit
 * `ignoresEquipClassRestrictions`. A knocked-out unit only takes an item
 * that can revive it (the potion).
 */
function canEquip(
  unit: Unit,
  name: string,
  item: PowerupInfo,
  player: number,
  powerups: ReadonlyMap<string, PowerupInfo>,
): boolean {
  if (unit.stats.notEquippable && !item.overrideEquippable) return false;
  if (item.deployRelation === "ally") {
    if (unit.player !== player) return false;
    if (item.deployDamaged && unit.hp >= maxHpOf(unit)) return false;
  } else if (item.deployRelation === "enemy" && unit.player === player) {
    return false;
  }
  if (!item.equipsOverExisting) {
    const clashes = unit.buffs.some(
      ({ spec }) =>
        spec.name === name ||
        (item.kind === "gear" &&
          !unit.stats.ignoresEquipClassRestrictions &&
          powerups.get(spec.name)?.equipCategory === item.equipCategory),
    );
    if (clashes) return false;
  }
  return !unit.knockedOut || (item.heal?.reviveFraction ?? 0) > 0;
}

/**
 * Every board tile ("x,y") a unit tile can be deployed on by `player`, by
 * the original's tile check FUN_00445610: a tile of `player`'s own deploy
 * zone with no one standing on it (a body lying there is stomped). A
 * standing `canBeDeployedTo` unit - a phantom, either side's - doesn't
 * count: it's stomped too (0x4456f8). With
 * `ontoBodies` - the wraith's `<DeployToEntityState>KnockedOut` - also any
 * tile on the board where a knocked-out body lies, as long as the body
 * isn't a crystal's and the tile isn't in the other side's deploy zone:
 * that case returns at 0x4456e2 without looking at the zone at all. With
 * `onBoard` - the bamboo's `<DeployInfo DisallowDeployZone="">GameBoard`,
 * the only unit deployed that way - the zone tiles give way to every
 * tile on the board nobody's standing on (but a phantom) and that's in
 * neither side's deploy zone (0x445848-0x445895). With `ontoType` - the
 * Wildwood's Elder Oak and its Sapling, the remake's own - also every tile
 * where a unit of `player`'s of that type stands, but in the other side's
 * zone. With `near` - the Sunscour's Buried Drum, the remake's own too -
 * only those of all these within its range (Manhattan) of a standing unit of
 * `player`'s of its type: the Drummer who plants it.
 */
export function unitDeployTiles(
  game: GameState,
  player: number,
  deployZone: readonly { x: number; y: number; player: number }[],
  ontoBodies: boolean,
  onBoard = false,
  ontoType: string | null = null,
  near: UnitStats["deploysNear"] = null,
): Set<string> {
  if (near) {
    const planters = game.units.filter(
      (u) =>
        u.typeName === near.typeName && u.player === player && !u.knockedOut,
    );
    const anywhere = unitDeployTiles(
      game,
      player,
      deployZone,
      ontoBodies,
      onBoard,
      ontoType,
    );
    return new Set(
      [...anywhere].filter((key) => {
        const [x, y] = key.split(",").map(Number) as [number, number];
        return planters.some(
          (u) => manhattanDistance(u, { x, y }) <= near.range,
        );
      }),
    );
  }
  const tiles = new Set<string>();
  const standing = (x: number, y: number) =>
    game.units.some(
      (u) =>
        !u.knockedOut && !u.stats.canBeDeployedTo && u.x === x && u.y === y,
    );
  if (onBoard) {
    for (let x = 0; x < game.board.width; x++) {
      for (let y = 0; y < game.board.height; y++) {
        const inAZone = deployZone.some((t) => t.x === x && t.y === y);
        if (!inAZone && !standing(x, y)) tiles.add(`${x},${y}`);
      }
    }
  } else {
    for (const tile of deployZone) {
      if (tile.player !== player || !inBounds(game.board, tile.x, tile.y)) {
        continue;
      }
      if (!standing(tile.x, tile.y)) tiles.add(`${tile.x},${tile.y}`);
    }
  }
  const inTheirZone = ({ x, y }: Unit) =>
    deployZone.some((t) => t.player !== player && t.x === x && t.y === y);
  for (const unit of game.units) {
    if (unit.typeName !== ontoType || unit.player !== player) continue;
    if (!inTheirZone(unit)) tiles.add(`${unit.x},${unit.y}`);
  }
  if (!ontoBodies) return tiles;
  for (const body of game.units) {
    if (!body.knockedOut || body.stats.victoryUnit) continue;
    if (standing(body.x, body.y)) continue;
    if (!inTheirZone(body)) tiles.add(`${body.x},${body.y}`);
  }
  return tiles;
}

/**
 * Every board tile ("x,y") dock item `name` can be played on by `player`
 * right now: all of them for a spell cast on the board, else the tiles of
 * the units it can go on. Empty for anything else - a plain unit's deploy
 * zone is worked out by the caller.
 */
export function itemTargetTiles(
  game: GameState,
  name: string,
  item: PowerupInfo,
  player: number,
  powerups: ReadonlyMap<string, PowerupInfo>,
): Set<string> {
  const tiles = new Set<string>();
  if (item.deployTarget === "gameBoard") {
    for (let x = 0; x < game.board.width; x++) {
      for (let y = 0; y < game.board.height; y++) tiles.add(`${x},${y}`);
    }
  } else if (item.deployTarget === "unit") {
    for (const unit of game.units) {
      if (canPlayItemOn(unit, name, item, player, powerups)) {
        tiles.add(`${unit.x},${unit.y}`);
      }
    }
  }
  return tiles;
}

/** The unit on (x, y) that `name` would go on - a standing one before a body lying under it - or null if there's none. */
export function itemTargetAt(
  game: GameState,
  x: number,
  y: number,
  name: string,
  item: PowerupInfo,
  player: number,
  powerups: ReadonlyMap<string, PowerupInfo>,
): Unit | null {
  const onTile = game.units.filter(
    (u) =>
      u.x === x && u.y === y && canPlayItemOn(u, name, item, player, powerups),
  );
  return onTile.find((u) => !u.knockedOut) ?? onTile[0] ?? null;
}
