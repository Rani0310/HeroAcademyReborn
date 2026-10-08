// How a tile thrown out of the door travels back to its rack slot.
//
// Read off the original rather than invented, as far as it goes:
//  - the tile moves on a CCSpawn of a CCJumpTo and a CCRotateBy: one
//    parabolic hop 60 points high (a fixed height, not scaled to how far
//    it's thrown) while spinning a whole multiple of 360 degrees - so it
//    tumbles once, end over end, on its way to the rack
//  - it lands with a CCScaleTo(0.125, 1.0) alongside a 0.125s CCEaseOut
//    CCMoveTo - so it flies bigger than rack size and settles down into
//    the slot as it arrives
//  - the door's own clip kicks its boot out 0.5s in, which is when a tile
//    should appear
//  - Game_Tile_Throw_To_Rack / Game_Tile_Land_InRack bracket the trip
//
// The exact flight duration and the stagger between tiles aren't
// recovered; those are picked to read well.

/** When the door's boot kick lands, in its open clip - the moment a tile comes out. */
export const TILE_LAUNCH_SECONDS = 0.5;
/** Gap between consecutive tiles leaving the door. */
export const TILE_STAGGER_SECONDS = 0.14;
/** How long the hop takes, and how long the settle into the slot at the end of it takes. */
export const TILE_FLIGHT_SECONDS = 0.5;
const TILE_SETTLE_SECONDS = 0.125;
/** Hop height: the original's own 60 points, and -hd art is 2 pixels per point. */
export const TILE_HOP_HEIGHT_PX = 60 * 2;
/** Full turns the tile tumbles on the way over (the original spins it by a multiple of 360 degrees). */
const TILE_SPIN_TURNS = 1;
/** How much larger than a racked tile one in flight is, settling to 1 as it lands. */
const TILE_FLIGHT_SCALE = 1.3;

/** A tile mid-throw: where it is, how high, and how big. */
export interface TileFlightSample {
  /** 0 at the door, 1 in the slot. */
  progress: number;
  /** How far above the straight line it sits, in canvas pixels. */
  lift: number;
  /** How far through its tumble it is, in radians. */
  rotation: number;
  /** Size relative to a tile sitting on the rack. */
  scale: number;
}

/**
 * Samples a throw `elapsed` seconds after it left the door, or null once
 * it has landed (and before it leaves, so a tile waiting its turn stays
 * hidden rather than sitting on the doorstep).
 */
export function sampleTileFlight(elapsed: number): TileFlightSample | null {
  if (elapsed < 0 || elapsed >= TILE_FLIGHT_SECONDS) return null;
  const progress = elapsed / TILE_FLIGHT_SECONDS;
  return {
    progress,
    // One hop: a parabola that leaves and lands flat, peaking mid-throw.
    lift: 4 * progress * (1 - progress) * TILE_HOP_HEIGHT_PX,
    // ...and one tumble, finishing upright exactly as it lands.
    rotation: progress * TILE_SPIN_TURNS * 2 * Math.PI,
    scale: flightScale(elapsed),
  };
}

/** The settle: full size for the flight, easing down to rack size over the last stretch. */
function flightScale(elapsed: number): number {
  const remaining = TILE_FLIGHT_SECONDS - elapsed;
  if (remaining >= TILE_SETTLE_SECONDS) return TILE_FLIGHT_SCALE;
  // CCEaseOut, rate 2: fast at first, easing into the slot.
  const p = 1 - remaining / TILE_SETTLE_SECONDS;
  return TILE_FLIGHT_SCALE + (1 - TILE_FLIGHT_SCALE) * Math.sqrt(p);
}
