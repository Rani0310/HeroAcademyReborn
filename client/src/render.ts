import type { Board, GridPos, Unit } from "@heroacademy/rules";
import { maxHpOf } from "@heroacademy/rules";
import type { AttachmentImage, PuppetPose } from "./puppet-loader.js";
import type { BitmapFont } from "@heroacademy/assets";
import { measureBitmapText } from "@heroacademy/assets";
import type { GemLook } from "./ap-wheel.js";
import { BANNER_MARGIN_POINTS } from "./big-attack-banner.js";
import { fitFontSize } from "./player-banner.js";
import { bioLabelBox, fitBioFontSize, wrapBioText } from "./unit-bio.js";
import type {
  BioContent,
  BioTiles,
  BioValue,
  UnitBioContent,
} from "./unit-bio.js";
import {
  CHAIN_LENGTH_SCALE_PER_POINT,
  CHAIN_LIFT_POINTS,
  LAUNCH_SPRITE_ROTATION_DEG,
} from "./chain-visuals.js";
import type { Rack } from "@heroacademy/rules";

const TILE_COLOR_A = "#2b303c";
const TILE_COLOR_B = "#262b36";
const MOVE_HIGHLIGHT_COLOR = "rgba(120, 170, 255, 0.35)";
const GRID_LINE_COLOR = "#3a3f4b";
const SELECTED_OUTLINE_COLOR = "#ffd75e";
// Puppet coordinate units -> canvas pixels, at a tile whose on-screen size
// is exactly PUPPET_UNITS_PER_TILE (i.e. scale 1:1) - #localTileSize()
// rescales per tile from there. Puppets are ~100-130 units tall
// (Puppet.sizeY); this picks a divisor that fits that height inside a
// tile. Chosen visually, not reverse-engineered - tune if art over/
// undersizes the tile once real puppets are on screen. Exported so
// game-controller.ts can convert a projectile's <ProjectileInfo> speed/
// arc-height (puppet-units) into board tiles for its own travel-time math
// (projectile-motion.ts) without duplicating the constant.
export const PUPPET_UNITS_PER_TILE = 100;
// Health bar's aspect ratio - matches the real Health-*.png art (154x18 hd/
// 77x9 sd, same ratio either way) so the bar scales as one unit with `ts`
// instead of a fixed pixel height that'd look right at only one distance.
const HEALTH_BAR_ASPECT = 154 / 18;
// How far above a unit's own feet anchor (#drawUnit's `feet`, see there)
// its health bar sits, as a multiple of `ts` - the real game floats it
// above the head, not the feet. Picked visually against a reference
// screenshot, not reverse-engineered - tune to taste.
const HEALTH_BAR_HEIGHT_ABOVE_FEET = 1.15;
// Diameter of the attack-target reticle (AttackReticle.png) and the
// blocked-target "no" icon (NO_Symbol.png) relative to the local tile
// size. Neither has size/animation data anywhere in the data files (both
// are flat root-level UI textures, not a .Puppet/.PuppetAnim pair -
// re/README.md's cocos2d-x note on GameScene/ConfirmLayer suggests this
// kind of chrome is drawn by engine code directly, not the data-driven
// Puppet/Aura system everything else here goes through), so this and the
// spin speed below are built to look right, not reverse-engineered.
const ATTACK_TARGET_RING_SCALE = 1.5;
// How fast the attack reticle spins, in radians/second, and which way -
// negative is counter-clockwise, matched against the real game rather than
// guessed; picked visually otherwise, see ATTACK_TARGET_RING_SCALE.
const ATTACK_TARGET_RING_SPIN_SPEED = -0.6;
const BLOCKED_TARGET_ICON_SCALE = 0.85;
// Where both icons above are centred, in cocos points above the target's
// position (its tile's centre, see #unitPoint): the original shows them
// through one sprite, a child of the unit's puppet put at its anchor point
// raised 10 points (0x52c21c, set at 0x43e92f in the unit-view builder).
const TARGET_ICON_LIFT_POINTS = 10;
// The blocked-target "no" icon pulses (grows/shrinks) at a steady rate
// instead of sitting static - amplitude is a fraction of BLOCKED_TARGET_ICON_SCALE's
// base size, speed in radians/second. Picked visually, see ATTACK_TARGET_RING_SCALE.
const BLOCKED_TARGET_PULSE_AMPLITUDE = 0.12;
const BLOCKED_TARGET_PULSE_SPEED = 3;

// The floating damage/heal numbers' size. 0.6 is the original's own
// CCNode::setScale on these labels, read straight out of the binary
// (_DAT_0052c250, applied where the flyout label pool is built - see
// re/findings/steam_flyout.c); the division by PUPPET_UNITS_PER_TILE in
// #drawFlyouts converts font pixels into tile-relative ones the same way
// every puppet part is converted.
const FLYOUT_FONT_SCALE = 0.6;
// How far above a unit's feet anchor a number starts, as a multiple of the
// local tile size - just clear of the health bar (HEALTH_BAR_HEIGHT_ABOVE_FEET).
// Picked visually; the original's own offset isn't recovered.
const FLYOUT_HEIGHT_ABOVE_FEET = 1.35;

// Where a TeleportSwap smoke puff sits, read out of the original
// (FUN_00432250 and its three callers in FUN_0042d720): its sprite's anchor
// point is (0.5, 0.1) - centred, with a tenth of it below the point - and
// the point is 12 points (0x52c268) below the tile's position, the one the
// board gives a unit standing there (vtable 0x38, 0x430dd2): its centre.
const SMOKE_PUFF_ANCHOR_Y = 0.1;
const SMOKE_PUFF_DROP_POINTS = 12;

// Where a SendTrain square's switch stands: the board builds it on the
// tile's position (its centre, vtable 0x38) less 14 points (0x52c608, at
// 0x4765a0) - 2 lower than the square's overlay (0x52c268, 0x476393).
const SWITCH_DROP_POINTS = 14;

// The rows a train's run is measured between, and how far past them it
// starts and ends, in lengths of the run from row 4's centre to row 0's:
// the original (FUN_00435980) asks the board for those two rows' points
// (vtable 0x38 at 0x435a2a/0x435a4a), starts the train 1.75 lengths behind
// row 4 (0x52c2f0) and runs it to 1.5 past row 0 (0x52c2e8).
const TRAIN_FROM_ROW = 4;
const TRAIN_TO_ROW = 0;
const TRAIN_LEAD_IN = 1.75;
const TRAIN_RUN_OUT = 1.5;

// How many tiles the dock (TileRack.png) holds - settings.xml's
// <tileRackWidth>. The hand's first this-many entries get a slot; the art
// is one continuous strip, so slots are just its width divided evenly.
export const TILE_RACK_SLOT_COUNT = 6;
// A hand tile's puppet is drawn at a local tile size of this fraction of
// one dock slot's width (dock width / TILE_RACK_SLOT_COUNT) - a bit under 1
// so the tiles sit comfortably within the dock rather than towering over
// the parapet. Picked visually against the reference screenshot, not
// reverse-engineered.
const HAND_TILE_SIZE_FRACTION = 0.9;
// Where a hand tile's puppet stands: its feet anchor sits this fraction of
// the dock art's height up from the dock's bottom edge, so the tiles read
// as standing on the base of the dock. Picked visually, see HAND_TILE_SIZE_FRACTION.
const HAND_TILE_FEET_ABOVE_DOCK_BOTTOM_FRACTION = 0.12;
// Gear/buff tile art (Sword, Scroll, ...) is authored to hover at a unit's
// hand height, so anchored at the feet line like a character it sinks off
// the bottom of the dock. This lifts a non-unit tile's anchor by this
// multiple of its local tile size so the item sits on the dock instead.
// Picked visually, see HAND_TILE_SIZE_FRACTION.
const HAND_NON_UNIT_LIFT_FRACTION = 0.6;
// The deploy-zone chevron marker (DeployZone01.png) is drawn centered in
// its tile at this fraction of the local tile size, keeping the art's own
// aspect ratio - a bit under 1 so it reads as a marker sitting on the
// tile, not a fill of it. Picked visually, not reverse-engineered.
const DEPLOY_ZONE_ICON_SCALE = 0.85;
// Same idea for a premium/special square's overlay art (PremiumTile_*.png
// from settings.xml) - these fill more of the tile than the deploy chevron
// does, so a touch larger. Picked visually.
const PREMIUM_TILE_ICON_SCALE = 0.92;

// The action-point wheel's layout, read out of the Steam binary's GameScene
// setup (0x47a1d0 - see re/findings/steam_flyout.c) rather than picked
// visually. Those values are cocos2d points from the screen's bottom-left,
// and -hd art is 2 pixels per point - this canvas works in -hd pixels (the
// dock draws its art 1:1, see #tileRackRect), so every point value is
// doubled. Checked against an iPhone screenshot of the real game: the
// wheel sits just left of the dock, fully on screen, with the arrow
// wrapping its left rim.
export const HD_PX_PER_POINT = 2;
/** How far a link beam runs on past each of its ends, in cocos points: the length its follow action gives the strip is the distance + 2 x 10 (0x404076, the 10.0 at 0x52c21c that FUN_00440220 sets). */
export const LINK_BEAM_OVERHANG_POINTS = 10;
/** How far above its target's position - its tile's centre, see #unitPoint - a shot lands, in cocos points: the original aims every projectile at the target's position + 8 (0x432ced in FUN_00432a10), the same 0x52c558 constant a chain bolt's ends use. */
export const SHOT_LANDING_LIFT_POINTS = CHAIN_LIFT_POINTS;
/** Wheel center, points from the left/bottom edge (_DAT_0052c6b0 / _DAT_0052c244). */
const AP_WHEEL_CENTER_POINTS = { x: 75, y: 26 };
/** The undo arrow's center relative to the wheel's, points, +y up (_DAT_0052c6ac / _DAT_0052c22c). */
const AP_ARROW_OFFSET_POINTS = { x: -16, y: 2.5 };
/** Gem i is anchored by its bottom-left corner (the wedge's point) on the wheel center, rotated by FIRST + i*STEP degrees (cocos: positive = clockwise, same as canvas) - one 72° pie slice per AP. */
const AP_GEM_FIRST_ROTATION_DEG = -91;
const AP_GEM_STEP_DEG = -72;

// The player banners across the top (see player-banner.ts): GameScene's
// layout from the Steam binary (0x47b004-0x47b345 for the art, 0x47fa99-
// 0x47fce7 for the labels and bars), the same in the iOS one. Cocos points
// from the screen's middle (x, + right) and its top edge (y, + down),
// doubled into the -hd pixels of the iPad's screen (DESIGN_SCREEN_WIDTH). Left side first, then right.
/** Both ribbons' middles, each anchored at the screen's middle by its inner end. */
const BANNER_Y_POINTS = 20;
/** The VS badge's centre, on the screen's middle. */
const VS_BADGE_Y_POINTS = 16;
/** Each name's box: its outer edge's middle. The box is 84x16 points. */
const BANNER_NAME_POINTS = [
  { x: -105, y: 20 },
  { x: 106, y: 20 },
] as const;
const BANNER_NAME_BOX_WIDTH_POINTS = 84;
/** A name's font size, which a long name shrinks from, down to the smallest (the label's minimum size). */
const BANNER_NAME_FONT_POINTS = 16;
const BANNER_NAME_MIN_FONT_POINTS = 8;
/** Each avatar's middle, and its scale: the iPad's, 8 points further out and down than the phone's and half as big again (0x47fd02-0x47fd3f). */
const BANNER_AVATAR_POINTS = [
  { x: -131, y: 25 },
  { x: 132, y: 25 },
] as const;
const BANNER_AVATAR_SCALE = 0.375;
/** Each bar's outer top corner. */
const BANNER_BAR_POINTS = [
  { x: -107, y: 4 },
  { x: 108, y: 4 },
] as const;
/** Each number's inner edge, at its middle. */
const BANNER_NUMBER_POINTS = [
  { x: -25, y: 8 },
  { x: 28, y: 8 },
] as const;
const BANNER_NUMBER_FONT_POINTS = 22;
/** The portrait's corner and scale on a bio card (0x440f13-0x440f4f); its width's what the header's laid out around. */
const BIO_INSET_POINTS = 7;
const BIO_PORTRAIT_SCALE = 0.3906;
/** The width the header makes room for when a type has no portrait (0x440e9e). */
const BIO_NO_PORTRAIT_POINTS = 50;
/** The bio's labels, as `labelWithString`'s box, size and minimum size. A label with no minimum never shrinks. */
const BIO_TITLE_Y_POINTS = 18;
const BIO_TITLE_BOX_POINTS = 142;
const BIO_TITLE_BOX_HEIGHT_POINTS = 26;
const BIO_TITLE_FONT_POINTS = 26;
const BIO_TITLE_MIN_FONT_POINTS = 12;
const BIO_CLASS_Y_POINTS = 37;
const BIO_CLASS_BOX_HEIGHT_POINTS = 18;
const BIO_CLASS_FONT_POINTS = 14;
const BIO_CLASS_MIN_FONT_POINTS = 8;
const BIO_SEPARATOR_Y_POINTS = 50;
const BIO_HP_Y_POINTS = 67;
/** The HP inset's left end, and the two halves of the HP label meeting at this x past the inset's end (0x441589-0x4415cc): each's box is 40 wide. */
const BIO_HP_INSET_X_POINTS = 45;
const BIO_HP_LABEL_MEET_POINTS = 20;
const BIO_ROW_FONT_POINTS = 16;
/** Every stat row's icon, the bullet after it and its label. The second column on the Defense row is Resist's (0x44225d, 0x4422d6, 0x44203f). */
const BIO_ICON_X_POINTS = 7;
const BIO_BULLET_X_POINTS = 35;
const BIO_LABEL_X_POINTS = 45;
const BIO_RESIST_ICON_X_POINTS = 107;
const BIO_RESIST_BULLET_X_POINTS = 135;
const BIO_RESIST_LABEL_X_POINTS = 145;
/** "Range:" ends here at its row's y, in a box 58 wide (0x4423f8-0x442442); its two rows sit half of 17 either side, 5 after it, with the first square 21 past the icon and 5 from the last square to the count (0x4424a9-0x442868). */
const BIO_RANGE_WORD_X_POINTS = 67;
const BIO_RANGE_WORD_BOX_POINTS = 58;
const BIO_RANGE_WORD_BOX_HEIGHT_POINTS = 20;
const BIO_RANGE_WORD_MIN_FONT_POINTS = 8;
const BIO_RANGE_ICON_GAP_POINTS = 5;
const BIO_RANGE_ROW_OFFSET_POINTS = 8.5;
const BIO_RANGE_ROW_GAP_POINTS = 17;
const BIO_RANGE_TILE_GAP_POINTS = 21;
const BIO_RANGE_COUNT_GAP_POINTS = 5;
const BIO_COUNT_FONT_POINTS = 12;
/** The help text's box: its top-left corner at this x and the footer's y, left-aligned and centred down it (0x442d7e-0x442d9e). */
const BIO_HELP_X_POINTS = 17;
const BIO_HELP_BOX_WIDTH_POINTS = 180;
const BIO_HELP_BOX_HEIGHT_POINTS = 60;
const BIO_HELP_FONT_POINTS = 12;
/** An item's help: the same x and width, but from this far down, larger, and from the top of a box that runs to 10pt from the card's foot (kAlignTopLeft, 0x44300a-0x44307e). */
const BIO_ITEM_HELP_Y_POINTS = 67;
const BIO_ITEM_HELP_FONT_POINTS = 16;
/** The title's colour, the class's, and a raised or lowered stat's; everything else keeps a label's default white. */
const BIO_TITLE_COLOR = "rgb(255, 255, 220)";
const BIO_CLASS_COLOR = "rgb(220, 220, 220)";
const BIO_TONE_COLORS = {
  plain: "rgb(255, 255, 255)",
  up: "rgb(50, 255, 50)",
  down: "rgb(255, 100, 100)",
} as const;
/** The bio's two drop shadows (0x440fc2, 0x440ff2): the title's, and every other label's. */
const BIO_TITLE_SHADOW = { x: 0.9, y: 0.9, alpha: 0.75, blur: 1.5 };
const BIO_LABEL_SHADOW = { x: 0.4, y: 0.6, alpha: 0.75, blur: 1.5 };
/** The fonts en.lproj/Localized.cfg names for the labels: `detailsFont` for the names, `headerFont` for the numbers (both in index.html's @font-face). */
const BANNER_NAME_FONT = "BlambotFXProLightBB";
const BANNER_NUMBER_FONT = "BlambotFXProHeavyLowerCapsBB";
/** The numbers' colour, (240, 240, 240); the names keep a label's default white. */
const BANNER_NUMBER_COLOR = "rgb(240, 240, 240)";
/**
 * Each label's drop shadow, from its DropShadowInfo (offset x, offset y,
 * alpha, brightness 0 = black, blur), offsets in points. The DLL's own
 * blur filter isn't recovered; its radius goes to the canvas's shadowBlur.
 */
const BANNER_NAME_SHADOW = { x: 1, y: 1, alpha: 0.75, blur: 1.5 };
const BANNER_NUMBER_SHADOW = { x: 0.9, y: 1.7, alpha: 0.75, blur: 0.5 };

// The academy door, left of the action-point wheel: the deck's tiles come
// out of it, and dropping a dock tile into it swaps that tile (not wired up
// yet).
//
// Drawn at native -hd size (one puppet unit per canvas pixel, like the
// dock's own art) - its texture is mostly padding, 212x210 around ~57x122
// of actual door, and each door puppet's Idle clip places that art itself
// relative to the puppet's origin. So both the normal and the TF2 door
// hang off this one anchor, exactly as the original positions them.
//
// The anchor itself came off the reference screenshot, not the binary: the
// door takes an anchor from its caller through a vtable call that isn't
// recovered, leaving only the (22, 32) point offset it subtracts from it.
// Measured against the wheel in that screenshot, the door's visible base
// sits on the screen's bottom edge, just in from the left - which puts the
// puppet's own origin here, below the canvas.
const DOOR_ANCHOR_X = 93;
const DOOR_PUPPET_SCALE = PUPPET_UNITS_PER_TILE;
/**
 * Where the deck count sits, relative to the door's origin. The original's
 * own offset for this label - (-5, -15) points - is measured from its Door
 * node, which isn't the same origin the puppet draws from, so it can't be
 * used as-is; this instead centers the number on the banner plate at the
 * door's foot (Door_Banner01's opaque box within its texture). Its look is
 * the original's: a size-19 near-black CCLabelTTF in Arial Rounded MT Bold.
 */
const DOOR_COUNT_OFFSET = { x: -57, y: -20 };
/**
 * The door's drop target, relative to its origin - a tile released in here
 * gets swapped. Sized off the drawn art rather than the texture (which is
 * mostly transparent padding, and would otherwise reach across to the
 * action-point wheel): the normal door's own art covers x -84..-28, y
 * -146..-25, and the TF2 one sits inside the same area, so one box serves
 * both, with a little slack around it for a dropped tile.
 */
const DOOR_HIT_BOX = { left: -95, right: -15, top: -155, bottom: -10 };
const DOOR_COUNT_FONT_PX = 19 * HD_PX_PER_POINT;
const DOOR_COUNT_COLOR = "#191919";

// The strip across the top of the screen - the player banners and the four
// buttons either side of them - is laid out on the iPad's screen, 512
// points wide: 1024 -hd pixels, the same 1024x768 box index.html lays the
// menus out in. The board's own canvas is a little narrower (960), so the
// strip is scaled to it whole, which keeps the buttons the size they are on
// the menus, and leaves the ribbons just the room they have on an iPad.
const DESIGN_SCREEN_WIDTH = 1024;

/**
 * Submit's centre, in cocos points in from the screen's right edge and up
 * from its bottom: GameScene puts it at (winWidth - 41, 25) - the 41.0 at
 * 0x52c6b8 and the 25.0 at 0x52c5c0 (0x47a289), the same in the iOS build
 * (0xd05be). Doubled into -hd pixels like the wheel's, its art drawn at its
 * own size.
 */
const SUBMIT_CENTER_POINTS = { fromRight: 41, fromBottom: 25 };
/**
 * The part of Submit's 256x180 art a press lands on: its plate, the box
 * round every pixel of UI_SubmitButton-hd.png more than half opaque. The
 * whole art would reach over the dock's last slot.
 */
const SUBMIT_PLATE = { left: 63, top: 45, right: 194, bottom: 136 };

/**
 * Next Game stands in Submit's place, at its centre (the same
 * (winWidth - 41, 25), 0x47a9ed), its plate the box round every pixel of
 * UI/NextGameButton-hd.png more than half opaque, as Submit's.
 */
const NEXT_GAME_PLATE = { left: 5, top: 4, right: 136, bottom: 95 };
/**
 * Its label (the button's CCLabelTTF, FUN_00428ad0 at 0x428d8d): the
 * HeaderFont setting (`0x59ee9c`, read at 0x4050f9 - en.lproj/Localized.cfg
 * sets it to BlambotFXProHeavyLowerCapsBB), size 32 points down to 8, in
 * colour (210, 220, 210) (0x47aa57), centred in the art less insets of 4
 * points each side and 7 top and bottom (0x47a993): 63x36 points on the
 * 71x50-point plate. Fitted as iOS fits a label (unit-bio.ts's
 * fitBioFontSize), its lines and all: Steam's renderer fits by width
 * alone, which leaves the two lines taller than the box.
 */
const NEXT_GAME_FONT = "BlambotFXProHeavyLowerCapsBB";
const NEXT_GAME_FONT_POINTS = 32;
const NEXT_GAME_MIN_FONT_POINTS = 8;
const NEXT_GAME_LABEL_INSET_POINTS = { x: 4, y: 7 };
const NEXT_GAME_LABEL_COLOR = "rgb(210, 220, 210)";

/**
 * Rematch's centre, in cocos points in from the screen's right edge and up
 * from its bottom: (winWidth - 41, 65), over Submit's - the 41.0 at
 * 0x52c6b8 and the 65.0 at 0x52c6b4 (0x47a7fd), the same in the iOS build
 * (0xd1578: -41.0, and 65.0 at 0xd15a4).
 */
const REMATCH_CENTER_POINTS = { fromRight: 41, fromBottom: 65 };
/** The part of Rematch's 142x50 art a press lands on: the box round every pixel of UI/RematchButton-hd.png more than half opaque, as Submit's. */
const REMATCH_PLATE = { left: 5, top: 2, right: 136, bottom: 47 };
/**
 * Its label is Next Game's - the same button, with the same font, size and
 * colour (0x47a7f0, 0x47a884; 0xd162c, 0xd16c2) - but in less of a margin:
 * 1 point each side and 4 top and bottom (0x47a7ba; 0xd15f4), 69x17 points
 * on the 71x25-point art.
 */
const REMATCH_LABEL_INSET_POINTS = { x: 1, y: 4 };

/**
 * The replay's film strip (Replay_ReplayBar.png) and fast-forward button
 * (UI_FFButton.png), centred where GameScene puts them, in cocos points
 * from the screen's bottom left: (245, 25), the 245.0 at 0x52c69c and the
 * 25.0 at 0x52c5c0 (0x47bb79), and (76, 26), the 76.0 at 0x52c698 and the
 * 26.0 at 0x52c244 (0x47bbf4) - the AP wheel's spot, which the replay puts
 * away. Doubled into -hd pixels like the wheel's, the art drawn at its own
 * size.
 */
const REPLAY_BAR_CENTER_POINTS = { x: 245, y: 25 };
const FAST_FORWARD_CENTER_POINTS = { x: 76, y: 26 };
/**
 * The part of fast-forward's 136x150 art a press lands on: its plate, the
 * box round every pixel of UI_FFButton-hd.png more than half opaque, as
 * Submit's (SUBMIT_PLATE) - the same kind of button (FUN_00428ad0).
 */
const FAST_FORWARD_PLATE = { left: 36, top: 42, right: 100, bottom: 106 };

/** The buttons along the top of the board: two either side of the player banners. */
export type HudButton = "back" | "settings" | "help" | "chat";
/**
 * Their centres, in cocos points from the top left of the iPad's 512-point
 * screen: the iOS build puts Back 22 in from the left and Settings 64, Help
 * 65 in from the right and Chat 23, all 18 down (0xd0ea2, 0xd0968, 0xd0bb4,
 * 0xd10e6). Steam has no Back, Help or Chat.
 */
const HUD_BUTTON_CENTER_POINTS: Record<HudButton, { x: number; y: number }> = {
  back: { x: 22, y: 18 },
  settings: { x: 64, y: 18 },
  help: { x: 512 - 65, y: 18 },
  chat: { x: 512 - 23, y: 18 },
};
/**
 * The part of each one's 136x150 art a press lands on: its plate, the box
 * round every pixel of the art more than half opaque, as Submit's - and as
 * index.html's .navbar-button. The whole art would reach over the next
 * button's plate.
 */
const HUD_BUTTON_PLATE = { left: 36, top: 42, right: 100, bottom: 106 };

// The script-driven hint arrow (TutorialArrow01.png - a white arrow with a
// black outline, matching the tutorial bubbles the same puzzles put their
// text in). The art points right, so an orientation is a rotation of it,
// and the arrow is pushed this far back along its own direction from
// whatever it points at, in canvas pixels, so it sits beside the target
// rather than on top of it. Both this and the bob below are built to look
// right - the original's own offsets for these aren't recovered.
const ARROW_TARGET_GAP = 20;
/** Its size in the shared 1024x768 design space (see DESIGN_SCREEN_WIDTH) - the -hd art is 128x128, drawn at the 64x64 its plain counterpart is, same as every other piece of screen chrome here. */
const ARROW_DESIGN_SIZE = 64;
/** How far the arrow drifts toward and away from its target, in canvas pixels, and how many of those round trips it makes a second. */
const ARROW_BOB_DISTANCE = 7;
const ARROW_BOB_HZ = 1.1;

// The victory/defeat celebration, drawn centred on the screen - see
// game-controller.ts's #gameOverEffectDraws() - at a canvas pixel per
// puppet unit: its -hd art at its own pixel size. The banner lands at a bit
// over half the screen's width, with the cheering units still visible
// around it. (It used to be drawn at half that, to undo the BoneRoot scale
// of 2 these clips carry being applied on top of their bones - see
// assets' attachmentTransformOps.)
const GAME_OVER_EFFECT_SCALE = PUPPET_UNITS_PER_TILE;

/** What a hint arrow points at, resolved by the renderer (which is what knows where any of these actually are) - see ArrowDraw. */
export type ArrowTarget =
  /** The action-point wheel, i.e. the script's "ResetButton". */
  | { kind: "apWheel" }
  /** A board square. */
  | { kind: "tile"; x: number; y: number }
  /** A slot of the tile rack, 0-based from the left. */
  | { kind: "handSlot"; slot: number };

/** The puzzle script's hint arrow for this frame - see game-controller.ts's #arrowDraw(). */
export interface ArrowDraw {
  /** TutorialArrow01.png. Null is not possible here: the controller omits the whole arrow when its art didn't load. */
  image: HTMLImageElement;
  target: ArrowTarget;
  /** Which way it points - the art's own direction is "Right". */
  orientation: "Up" | "Down" | "Left" | "Right";
  /** The controller's animation clock (ms), for the bob. */
  animMs: number;
}

/**
 * One of the two puppets in a finished challenge's celebration (the burst
 * and its "YOU ARE VICTORIOUS!" / defeated banner), already sampled for
 * this frame - see game-controller.ts's #gameOverEffects(). Placed on the
 * screen rather than anchored to a board square the way a unit's effects
 * are: its `corner` point goes on the middle of the screen.
 */
export interface GameOverEffectDraw {
  pose: PuppetPose;
  /**
   * The puppet's CornerOffset point this frame, in the pose's own space
   * (puppet units, +y down) - see puppet-loader.ts's cornerPoint. The
   * challenge celebration's is 130 below its origin, which is what lifts
   * "Victory!" above the middle to clear the end-of-challenge card's
   * buttons; the defeat puppets' is (0, 0).
   */
  corner: { x: number; y: number };
}

/** One of the buttons along the top of the board, already resolved to this frame's art - see game-controller.ts's #hudButtonDraws(). */
export interface HudButtonDraw {
  button: HudButton;
  /** Its art, e.g. UI_BackButton.png, or the _Pressed twin while it's held. */
  image: HTMLImageElement;
}

/** A turn being played back on an online game's board - see game-controller.ts's #replayDraw. Either art is null when it didn't load, and isn't drawn. */
export interface ReplayDraw {
  /** The film strip over where the dock was, Replay_ReplayBar.png. */
  bar: HTMLImageElement | null;
  /** Fast-forward, UI_FFButton.png - its _Pressed twin while it's held. */
  fastForward: HTMLImageElement | null;
}

/** Next Game, in Submit's place on an online game's board - see game-controller.ts's #nextGameButtonDraw. */
export interface NextGameButtonDraw {
  /** UI/NextGameButton.png, its _Pressed twin while it's held. */
  image: HTMLImageElement;
  /** Its words, one line to a line break. */
  label: string;
}

/** Rematch, over Submit on a finished online game's board - see game-controller.ts's #rematchButtonDraw. */
export interface RematchButtonDraw {
  /** UI/RematchButton.png, its _Pressed twin while it's held. */
  image: HTMLImageElement;
  /** Its word. */
  label: string;
  /** RematchButton01Overlay.png at `alpha`, centred over it; null when its art didn't load. */
  overlay: { image: HTMLImageElement; alpha: number } | null;
}

/** Submit, on an online game's board - see game-controller.ts's #submitButtonDraw. */
export interface SubmitButtonDraw {
  /** UI_SubmitButton.png, its _Pressed twin while it's held, or UI_SubmitButtonDis.png once the turn's sent. */
  image: HTMLImageElement;
  /** UI_SubmitButtonOverlay.png at `alpha`, while it glows; null otherwise. */
  overlay: { image: HTMLImageElement; alpha: number } | null;
}

/** A tile in flight from the door to its dock slot - see game-controller.ts's #tileFlights. */
export interface TileFlightDraw {
  /** The tile's own art, sampled like any dock tile's. */
  pose: PuppetPose;
  /** Which dock slot it's heading for. */
  slot: number;
  /** 0 at the door, 1 landed in the slot. */
  progress: number;
  /** How far above the straight line it sits, in canvas pixels - see tile-flight.ts. */
  lift: number;
  /** How far through its mid-air tumble it is, in radians. */
  rotation: number;
  /** Size relative to a tile resting on the rack. */
  scale: number;
}

/** The academy door beside the dock, already sampled for this frame. */
export interface DoorDraw {
  /** Its closed-idle pose (DoorIdleClosed01). */
  pose: PuppetPose;
  /** Tiles still in the player's deck - drawn on the door's banner. */
  deckCount: number;
}

/** The action-point wheel, already sampled for this frame - see ap-wheel.ts. */
export interface ApWheelDraw {
  /** ActionPoints_MetalBG.png - the wheel itself, and its click area. */
  background: HTMLImageElement;
  /** ActionPoints_Arrow.png - null if it failed to load (then simply not drawn). */
  arrow: HTMLImageElement | null;
  /** ActionPoints_Gem.png - null if it failed to load (then simply not drawn). */
  gem: HTMLImageElement | null;
  /** The arrow only shows while there's something to undo. */
  arrowVisible: boolean;
  /** One per AP slot, index-aligned with AP_GEM_FIRST_ROTATION_DEG's order. */
  gems: GemLook[];
  /** Effect puppets on the wheel, over the gems - the gem a TF2 stomp's action point lights (game-controller.ts's #showApRegen). */
  effects: ApWheelEffectDraw[];
}

/** A puppet effect on the action-point wheel, already sampled for this frame. */
export interface ApWheelEffectDraw {
  pose: PuppetPose;
  /** Turned about the wheel's centre, degrees clockwise, as the gems are. */
  rotationDeg: number;
  /** Where its art origin stands from the wheel's centre before it's turned, puppet units (+y down) - one -hd pixel each, as the wheel's own art is drawn. */
  offsetUnits: { x: number; y: number };
}

/**
 * A board-art image's playable-grid quadrilateral, as a fraction of the
 * image's own width/height (0,0 = image top-left, 1,1 = image bottom-
 * right). Lets #gridToCanvas place any tile (x,y) with a bilinear
 * interpolation across these 4 corners, so the interactive grid actually
 * matches a perspective board image's drawn floor instead of a flat
 * uniform grid stretched over it.
 */
interface BoardCalibration {
  topLeft: GridPos;
  topRight: GridPos;
  bottomLeft: GridPos;
  bottomRight: GridPos;
}

/**
 * Measured directly off the real board-art PNGs (not reverse-engineered
 * from the engine - re/README.md's "Board tile→screen positioning" traced
 * the original's own formula shape but not its exact pixel constants, so
 * this instead measures where each image's own drawn tile-grid boundary
 * actually falls), for GameBoard03-hd.png, 1024x768: outer floor edge at
 * pixel corners (86,150) top-left / (934,150) top-right / (50,588)
 * bottom-left / (975,588) bottom-right - converted here to fractions of
 * the image size.
 *
 * These corners came from a statistical measurement, not eyeballing a
 * crop: the cracked-stone texture has enough incidental light/dark lines
 * that a human (and a naive per-pixel brightness scan) reliably mistakes
 * a crack for the true tile seam - repeatedly, in this exact file's
 * history, including an initial top-right corner (902) that was off by
 * 32px this same way. What actually works: for a fixed horizontal band of
 * y-rows, compute each column's local left/right brightness derivative at
 * every row in the band, and only keep an x position where a large
 * majority of *independent* rows agree on both the sign and rough
 * location of a step - a real seam produces the same step at (almost)
 * every row since it's one continuous edge, while a crack's path is
 * irregular enough that it essentially never lines up at the same x
 * across many unrelated rows. Run at three horizontal bands (near the top
 * row, the middle, and the bottom row), this cleanly recovers all 8
 * internal column boundaries plus both outer edges at each band, and the
 * per-band edge positions extrapolate to consistent, sensible corners
 * (comparable left/right perspective spread, unlike the old numbers).
 *
 * Checked by overlaying this same corrected quadrilateral on
 * GameBoard-hd.png, OrcGameBoard-hd.png, GameBoard_Shaolin-hd.png, and
 * GameBoard_TF2-hd.png (all also 1024x768) - every one lines up with that
 * image's own drawn grid essentially exactly, confirming every board uses
 * the same fixed camera/perspective template with only the floor texture
 * swapped. One calibration therefore covers every board art file.
 */
const BOARD_CALIBRATION: BoardCalibration = {
  topLeft: { x: 86 / 1024, y: 150 / 768 },
  topRight: { x: 934 / 1024, y: 150 / 768 },
  bottomLeft: { x: 50 / 1024, y: 588 / 768 },
  bottomRight: { x: 975 / 1024, y: 588 / 768 },
};

/**
 * Measured y pixel (1024x768) of each of the settings.xml boardHeight=5
 * board's 6 horizontal row seams (row 0's top edge through row 4's bottom
 * edge), i.e. BOARD_CALIBRATION's own homography's implied row positions
 * one #gridToCanvas actually draws to. Found the same way as
 * BOARD_CALIBRATION's own corners (per-row-band brightness-derivative
 * consistency scan - see that comment), independently on both
 * GameBoard03-hd.png ([146, 222, 305, 398, 491, 590]) and
 * OrcGameBoard-hd.png ([148, 225, 305, 394, 488, 590]) - the two
 * measurements agree to within ~4px (texture noise), confirming every
 * board shares these same row positions (as BOARD_CALIBRATION's own
 * comment already found for the outer corners), so values below are
 * their average.
 *
 * These do NOT sit at even 1/5 steps between BOARD_CALIBRATION's top (150)
 * and bottom (588) y - e.g. row 2's seam measures ~305, not the ~316 a
 * uniform projective divide predicts - a ~11px bow that highlight/
 * selection quads drawn from the homography's own y alone visibly missed,
 * overshooting into the row below. This matches a real finding from
 * decompiling the original engine (re/README.md's "Board tile→screen
 * positioning"): row placement is `boardPos.y + tileSize.y*tileY -
 * rowCorrection(tileY)`, where `rowCorrection` is a summed quadratic term,
 * not a flat per-row offset or a plain perspective divide - i.e. this
 * bow is a genuine feature of the original camera, not a measurement
 * artifact. x is left alone (BOARD_CALIBRATION's homography still owns
 * it): the decompiled formula's rowCorrection subtracts only from
 * worldY, never worldX, and #gridToCanvas's own homography already
 * produces one x per row that's independent of which corner it's read
 * from (see BOARD_CALIBRATION's own quad being column-symmetric) so
 * there's no equivalent column-bow to correct for.
 */
const BOARD_ROW_SEAM_Y = [147, 224, 305, 396, 490, 590].map((y) => y / 768);

/** Identity quad spanning the whole canvas - used when there's no real board-art image to calibrate against, giving the old flat uniform grid. */
const FLAT_CALIBRATION: BoardCalibration = {
  topLeft: { x: 0, y: 0 },
  topRight: { x: 1, y: 0 },
  bottomLeft: { x: 0, y: 1 },
  bottomRight: { x: 1, y: 1 },
};

interface Quad {
  tl: GridPos;
  tr: GridPos;
  bl: GridPos;
  br: GridPos;
}

/**
 * A projective transform mapping the unit square (u,v ∈ [0,1]) onto an
 * arbitrary quadrilateral - the "square-to-quad" mapping from Paul
 * Heckbert's 1989 thesis on texture mapping (the standard closed-form
 * algorithm for this, not derived from scratch here). Plain bilinear
 * interpolation across the 4 corners (what this project used at first)
 * gets the quad's own outer edges right but not its interior: a real
 * camera's perspective foreshortens non-linearly toward the horizon
 * (that's what the `a13`/`a23` perspective-divide terms below capture),
 * while bilinear spaces interior points evenly in (u,v) regardless - so
 * a bilinear grid's outer trapezoid matches a photographed/rendered
 * perspective grid but its internal grid lines drift out of alignment,
 * which is exactly what motivated this fix.
 */
interface Homography {
  a11: number;
  a21: number;
  a31: number;
  a12: number;
  a22: number;
  a32: number;
  a13: number;
  a23: number;
}

/** `tl`/`tr`/`br`/`bl` are the quad's 4 corners in output (canvas-pixel) space, wound the same way `Quad` always is here. */
function computeHomography(
  tl: GridPos,
  tr: GridPos,
  br: GridPos,
  bl: GridPos,
): Homography {
  const dx1 = tr.x - br.x;
  const dx2 = bl.x - br.x;
  const dx3 = tl.x - tr.x + br.x - bl.x;
  const dy1 = tr.y - br.y;
  const dy2 = bl.y - br.y;
  const dy3 = tl.y - tr.y + br.y - bl.y;

  // dx3 == dy3 == 0 means the quad is actually a parallelogram (e.g. the
  // flat-fallback identity rect) - no perspective divide needed, plain
  // affine. Otherwise solve for the two perspective coefficients from the
  // remaining corner (the standard Heckbert derivation).
  let a13 = 0;
  let a23 = 0;
  if (dx3 !== 0 || dy3 !== 0) {
    const denom = dx1 * dy2 - dx2 * dy1;
    a13 = (dx3 * dy2 - dx2 * dy3) / denom;
    a23 = (dx1 * dy3 - dx3 * dy1) / denom;
  }

  return {
    a11: tr.x - tl.x + a13 * tr.x,
    a21: bl.x - tl.x + a23 * bl.x,
    a31: tl.x,
    a12: tr.y - tl.y + a13 * tr.y,
    a22: bl.y - tl.y + a23 * bl.y,
    a32: tl.y,
    a13,
    a23,
  };
}

function applyHomography(h: Homography, u: number, v: number): GridPos {
  const denom = h.a13 * u + h.a23 * v + 1;
  return {
    x: (h.a11 * u + h.a21 * v + h.a31) / denom,
    y: (h.a12 * u + h.a22 * v + h.a32) / denom,
  };
}

function dist(a: GridPos, b: GridPos): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Even-odd-free point-in-convex-quad test: true iff every edge's cross product has the same sign (point is on the same side of all 4 edges). */
function pointInQuad(px: number, py: number, quad: Quad): boolean {
  const pts = [quad.tl, quad.tr, quad.br, quad.bl];
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % 4]!;
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    if (cross !== 0) {
      const s = Math.sign(cross);
      if (sign === 0) sign = s;
      else if (s !== sign) return false;
    }
  }
  return true;
}

/** Everything the renderer needs to draw one frame, owned by GameController. */
/**
 * The real health-bar art (`UI/Health-*.png`, see game-controller.ts's
 * #loadHealthBarArt()): a dark background strip, a green fill (`main`), a
 * yellow "just lost" trail (`effect` - drawn behind `main` at a hit's
 * pre-damage width so it shows through the gap while `main` drains down to
 * the post-damage width, see #drawHealthBar), and a red low-health swap for
 * `main` once the fraction gets low. Any entry can be null (that asset
 * failed to load) - #drawHealthBar falls back to a flat colored rect for
 * whichever piece is missing.
 */
export interface HealthBarImages {
  background: HTMLImageElement | null;
  main: HTMLImageElement | null;
  effect: HTMLImageElement | null;
  lowWarning: HTMLImageElement | null;
  /** HP_Debuff.png: the striped end over the share of the bar a lowered max HP took (see RenderState.healthBarLoss). */
  debuff: HTMLImageElement | null;
}

/**
 * The player banners across the top of the board this frame - see
 * player-banner.ts and game-controller.ts's #playerBannerDraw(). Their
 * bars are drawn in the health-bar art (`healthBarImages`).
 */
export interface PlayerBannerDraw {
  /** UI/PlayerBanner-iPad.png: a grey ribbon curling down at its right end. The left side draws it mirrored. */
  banner: HTMLImageElement;
  /** VsBadge.png - null if it failed to load, and then it isn't drawn. */
  vsBadge: HTMLImageElement | null;
  /** How visible both numbers are, 0-1: they only show while the screen is touched. */
  numberOpacity: number;
  /** The left side (player 0), then the right (player 1). */
  sides: [PlayerBannerSide, PlayerBannerSide];
}

/** A unit bio card's art - see game-controller.ts's #loadUnitBioArt. Without its background there's no card; any other piece that's missing is simply left off. */
export interface UnitBioArt {
  background: HTMLImageElement;
  separator: HTMLImageElement | null;
  wideSeparator: HTMLImageElement | null;
  hpInset: HTMLImageElement | null;
  hpBar: HTMLImageElement | null;
  hpIcon: HTMLImageElement | null;
  bullet: HTMLImageElement | null;
  physicalDamage: HTMLImageElement | null;
  magicalDamage: HTMLImageElement | null;
  defense: HTMLImageElement | null;
  resist: HTMLImageElement | null;
  rangeIcon: HTMLImageElement | null;
  rangeTile: HTMLImageElement | null;
  moveIcon: HTMLImageElement | null;
  moveTile: HTMLImageElement | null;
}

/** One unit bio card on screen this frame - see unit-bio.ts. Over everything. */
export interface UnitBioDraw {
  art: UnitBioArt;
  /** The piece's `<Portrait>`, if it has one. */
  portrait: HTMLImageElement | null;
  content: BioContent;
  /** The card's centre, in canvas pixels. */
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

/** One side of the player banners - see PlayerBannerDraw. */
export interface PlayerBannerSide {
  /** The banner's `_Color` mask tinted in the player's colour, drawn over the grey ribbon - null with no mask or no colour. */
  tint: HTMLCanvasElement | null;
  /** The player's avatar, and its `_Color` mask tinted in their colour to lay over it (null with no mask or no colour) - null on a board that shows no avatars. */
  avatar: { picture: HTMLImageElement; tint: HTMLCanvasElement | null } | null;
  name: string;
  /** The pool's percentage, or how many units the side has left - see player-banner.ts's bannerNumber. */
  number: string;
  /** How much of the bar the green fill covers, 0-1. */
  fill: number;
  /** Where the yellow trail behind it has got to, 0-1. */
  trail: number;
  /** The red low-health pulse's opacity, 0-1. */
  lowWarning: number;
}

/**
 * One aura effect to draw on a unit this frame - its sampled pose plus
 * where it goes: `at`, its origin from the unit's tile centre in puppet
 * units, +y down, the unit's facing already applied (see puppet-loader.ts's
 * auraOffset), and `zOrder` deciding whether it's painted behind the unit
 * sprite (< 0) or over it (>= 0). From settings.xml's `<Aura>` table via
 * game-controller.ts.
 */
export interface AuraDraw {
  pose: PuppetPose;
  zOrder: number;
  at: { x: number; y: number };
  /** The aura's node scaled about `about`, its position from `at`, in puppet units - a scroll's glow as it comes and goes. */
  squash?: { x: number; y: number; about: { x: number; y: number } };
}

/** An item's own art, small, on the unit carrying it - see puppet-loader.ts's helperIconOffset. `at` is its origin from the tile's centre, in puppet units. */
export interface HelperIconDraw {
  pose: PuppetPose;
  at: { x: number; y: number };
  scale: number;
}

/** A one-shot VFX puppet with no owning unit - a "power" dock item's `<DeployEffect>` at its impact tile (see game-controller.ts's #castEffects). `x`/`y` are board-tile coordinates, same convention as a unit's own position. */
/**
 * One floating damage/heal number in flight - the original's own
 * `CCLabelBMFont` flyout (damageflyout.fnt / healingflyout.fnt), already
 * sampled for this frame by game-controller.ts. `x`/`y` are board-tile
 * coordinates; `rise` is how far above the unit's head it has drifted, in
 * tile heights; `alpha` fades it out at the end.
 */
export interface FlyoutDraw {
  text: string;
  font: BitmapFont;
  page: HTMLImageElement;
  x: number;
  y: number;
  rise: number;
  alpha: number;
}

/**
 * One of the three plus signs that float off a unit as it heals - the
 * original's HealingCross.png sprites (see game-controller.ts's
 * #healCrosses), already sampled for this frame. `x`/`y` are the unit's
 * board tile; `offsetPoints` is where the cross sits from the unit's
 * position, in cocos points (y up); `scale` and `alpha` are its own.
 */
export interface HealCrossDraw {
  x: number;
  y: number;
  offsetPoints: { x: number; y: number };
  scale: number;
  alpha: number;
}

/**
 * A big attack's name over its attacker, or a replayed swap's "Swapped an
 * item!" - the original's own BigNotify.fnt label (see
 * big-attack-banner.ts), already sampled for this frame by
 * game-controller.ts. `over` is the attacker's board tile, or null for the
 * middle of the screen; `dropPoints` is how far below that the label is
 * centred, in cocos points. `page` is the font's page already tinted (BANNER_TINT).
 */
export interface BannerDraw {
  text: string;
  font: BitmapFont;
  page: CanvasImageSource;
  over: GridPos | null;
  dropPoints: number;
  alpha: number;
}

/**
 * One half of a NinjaSmoke puff (a TeleportSwap - see game-controller.ts's
 * #smokePuffs and teleport-swap.ts), already sampled for this frame. The
 * original draws NinjaSmoke_Top.png just behind whoever stands on the tile
 * (z - 10) and NinjaSmoke_Bottom.png over everything (z + 1000), which is
 * what `layer` says. `x`/`y` are board-tile coordinates; `scale` is on top
 * of the art's own size.
 */
export interface SmokePuffDraw {
  image: HTMLImageElement;
  layer: "back" | "front";
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

/**
 * A SendTrain square's switch (settings.xml's `<puppet>`,
 * Effects/Train/TrainSwitch01), already sampled for this frame: on square
 * (x, y), SWITCH_DROP_POINTS below its centre. The board puts it in the
 * scene at the square's unit z (vtable 0xa8, 0x476513) as it's built, so a
 * unit standing on the square draws over it.
 */
export interface SwitchDraw {
  x: number;
  y: number;
  pose: PuppetPose;
}

/**
 * A train running down `column` this frame (see game-controller.ts's
 * #trainRuns), its pose already sampled: `progress` 0 where it starts,
 * TRAIN_LEAD_IN lengths behind row 4 (a length being row 4's centre to row
 * 0's), to 1 where it ends, TRAIN_RUN_OUT past row 0 - a straight line on
 * screen at a steady speed (the original's CCMoveTo, FUN_00435980). It's
 * at z 1 (reordered there at 0x4359c0), over the board's art but under the
 * squares' overlays (z 8, 0x476332) and every unit. `facing` -1 for player
 * 1's train, which the unit view builder mirrors as it does that side's
 * units.
 */
export interface TrainDraw {
  column: number;
  progress: number;
  pose: PuppetPose;
  facing: 1 | -1;
}

/** How far apart in depth two rows' units stand: a unit's node is at z 10 x (rows - row) + 10 (FUN_004543f0). */
export const ROW_Z = 10;
/** The `z` of an effect over every unit, whatever its row: the original's from 500 (the typhoon) up to 2000 (a combo's number), where the nearest row is at 60. */
export const OVER_UNITS = Infinity;

export interface CastEffectDraw {
  /**
   * Its depth, from that of a unit on its tile's row: a unit in a nearer
   * row covers a slash (0) or a hit's burst (1). At ROW_Z it's over the
   * next row's units too, as the later of two at the same depth - so at 0
   * it's over its own row's. An effect the original makes a unit's child
   * (the slash, a clip's own effects) is at 0. One on the dock (`dock`) is
   * behind the tiles below 0 and over them otherwise.
   */
  z: number;
  pose: PuppetPose;
  x: number;
  y: number;
  /** Multiplies the tile-relative scale a unit's puppet on the same tile gets. 1 for every effect the game spawns today: the original's spawner (FUN_00434ff0) never scales one; an effect spawned at another's bone takes its parent's. */
  scale: number;
  /** Where the effect's art origin stands, in puppet units from its tile's centre (+y down, the spawner's facing already applied): the point the original put its node on - a unit's position, one of its bones, ... - less the effect's own CornerOffset (see game-controller.ts's #loadAndPushCastEffect). A turned one (`aimAt`, `struckFrom`) stands its node point here instead, and `aimOrigin` hangs its art from it. */
  offsetUnits: { x: number; y: number };
  /** -1 mirrors it: an effect a unit spawns at one of its bones faces the way the unit does. Absent: 1. */
  facing?: 1 | -1;
  /** Set for a puppet `<LaunchArt>` (the pyro's flame): turned to point at this spot (fractional tiles - where the shot lands) instead of mirrored. */
  aimAt?: GridPos;
  /** With `aimAt` or `struckFrom`: the point in the puppet's own art (puppet units, +y up) it emits from, which is put on the launch point - its CornerOffset (see puppet-loader.ts's AnimatedPuppet.cornerOffset). */
  aimOrigin?: { x: number; y: number };
  /** Set for a hit's burst: turned about its point, like `aimAt`, to face along the blow that came from this tile - see hit-reaction.ts's impactEffectFor. */
  struckFrom?: GridPos;
  /**
   * Set for an effect on a dock tile (a respawned unit's): it hangs from
   * the point slot `slot`'s piece stands on (see handSlotPoint; `art` is
   * that piece's art offset), at the dock's tile size, instead of from a
   * board tile - `x`/`y` are unused. Drawn with the dock's tiles: behind
   * them when its `z` is below 0, over them otherwise.
   */
  dock?: { slot: number; art: { x: number; y: number } };
}

/**
 * A ranged attack's flying visual, already sampled for this frame - see
 * game-controller.ts's #advanceProjectiles and database.xml's
 * `<ProjectileInfo>`. It flies in screen space from the attacker's
 * BoneLaunchpoint (the tile centre for a clip with no such bone) to
 * SHOT_LANDING_LIFT_POINTS above the target's position. `image` is always a
 * plain flattened image, even for a `<Puppet>`-driven projectile (a
 * grenade/rocket/axe/knife) - see game-controller.ts's flattenToImage for
 * why that's drawn the same simple rotated-sprite way as a flat `<Art>`
 * one.
 */
export interface ProjectileDraw {
  image: AttachmentImage;
  /** The attacker's and target's whole tiles. */
  from: GridPos;
  to: GridPos;
  /** Where the attacker's BoneLaunchpoint was at launch: puppet units from its tile's centre, +y down, facing applied (see game-controller.ts's #bonePoint). Null for a clip with no such bone. */
  launchOffsetUnits: { x: number; y: number } | null;
  /** How far along it is, 0 at launch to 1 on arrival. */
  fraction: number;
  /** Extra vertical lift (puppet-units, +Y up) above the straight line - an Arc projectile's current height mid-flight (0 for Direct - see projectile-motion.ts's arcLift). */
  liftUnits: number;
  /** `"direction"` faces the sprite along its launch -> landing line on screen; `"spin"` instead uses `spinAngle`, ignoring direction (a tumbling grenade/axe/shuriken spins in place). */
  orient: "direction" | "spin";
  /** Current spin angle, radians - only consulted when `orient` is `"spin"` (see game-controller.ts's #advanceProjectiles: elapsed seconds * spinRevsPerSec * 2π). */
  spinAngle: number;
}

/**
 * One flicker of a chain attack's bolt (a Chain `<ProjectileInfo>`'s
 * `<LaunchArt>`), already sampled for this frame - see chain-visuals.ts.
 * Stretched from `from` to `to` (whole tiles: the two chain links),
 * CHAIN_LIFT_POINTS above each one's position, centred on the midpoint.
 */
/**
 * One end of a link beam: `offsetUnits` puppet units from `tile`'s centre
 * (see #fromTileCentre) - a bone of the unit standing there.
 */
export interface LinkBeamEnd {
  tile: GridPos;
  offsetUnits: { x: number; y: number };
}

/**
 * A link's beam this frame - the TF2 medic's, see game-controller.ts's
 * #linkBeams. A strip from `from` to `to` and LINK_BEAM_OVERHANG_POINTS past
 * each, as thick as its art is tall: each of `layers`' art tiled along it
 * at its own size, `scroll` art widths along from the `from` end, with
 * `mask` stretched over the whole strip to fade its ends and edges, at
 * `opacity`.
 */
export interface LinkBeamDraw {
  from: LinkBeamEnd;
  to: LinkBeamEnd;
  /** LinkArt then LinkArt2: the original's z 100 and z 101. Null for one there's no art for. */
  layers: ({ image: AttachmentImage; scroll: number } | null)[];
  mask: AttachmentImage | null;
  opacity: number;
}

export interface ChainBoltDraw {
  image: AttachmentImage;
  from: GridPos;
  to: GridPos;
  /** Height scale - later hops of a chain are thinner. */
  thickness: number;
  /** Turned end over end. */
  flipped: boolean;
  opacity: number;
}

/**
 * A one-shot sprite at a unit, already sampled for this frame - a chain
 * burst (`anchor: "center"`, CHAIN_LIFT_POINTS above the unit's position) or
 * a sprite `<LaunchArt>` (`anchor: "bottomLeft"` at the attacker's position, its
 * art turned from pointing up-right to pointing at `aimAt`) - see
 * chain-visuals.ts. `at`/`aimAt` are whole tiles.
 */
export interface EffectFlashDraw {
  image: AttachmentImage;
  at: GridPos;
  anchor: "center" | "bottomLeft";
  aimAt: GridPos | null;
  scale: number;
  opacity: number;
}

export interface RenderState {
  units: Unit[];
  /** "x,y" keys the selected unit can move to */
  moveRange: Set<string>;
  attackTargets: Unit[];
  /** Units within the selected unit's min/max attack range but not a valid target (an ally, or an enemy blocked by line of sight) - see game-controller.ts's computeBlockedTargets(). Drawn with the "no" icon instead of the attack reticle. */
  blockedTargets: Unit[];
  /** Allies the selected healer can heal or revive - see game-controller.ts's healTargets. Drawn as a green ring instead of the attack reticle. */
  healTargets: Unit[];
  /** Allies the selected unit's ally ability (the ninja's swap) reaches - see game-controller.ts's allyAbilityTargets. Drawn with the gold ally ring. */
  allyAbilityTargets: Unit[];
  /** Attack targets the original marks with its second attack reticle (FUN_0044b530's frame 1): bodies the selected unit would raise a unit from (the necromancer's), and units its cut-down bonus or execute would land on (the axe thrower's against one that isn't Wounded, the warrior's against one that is). Drawn with raiseTargetRingImage, and left out of attackTargets. */
  raiseTargets: Unit[];
  /** Bodies a readied tile can be deployed onto (a wraith rising out of one) - the original marks them with the ability reticle (FUN_00477d10 at 0x477f4d), the gold ring the ninja's swap targets get. */
  bodyDeployTargets: Unit[];
  /** Attack targets the selected unit would lunge at (the chieftain's Intercept): the original marks them with the ability reticle too (FUN_0044b530's frame 4, 0x44b5c2), and they're left out of attackTargets. */
  lungeTargets: Unit[];
  selectedUnit: Unit | null;
  /** Current animation pose per on-board unit id - see puppet-loader.ts. A unit with no entry (its art failed to load - game-controller.ts warns) draws no sprite. */
  poses: Map<number, PuppetPose>;
  /** Where to actually draw each unit id (board-tile coordinates, can be fractional mid-move) - falls back to the unit's own x/y when absent. */
  visualPositions: Map<number, GridPos>;
  /** Every tile glowing right now ("x,y" -> opacity 0..1): the move range and the tiles a readied hand tile can go on, each fading in or out - see tile-glow.ts. */
  tileGlow: Map<string, number>;
  /** How visible each unit id is, 0..1 - below 1 only mid-teleport (see game-controller.ts's #teleports). Falls back to 1 when absent. */
  unitOpacity: Map<number, number>;
  /** Which way each on-board unit id is currently facing: 1 = right (+x, unflipped art), -1 = left (mirrored). Falls back to 1 when absent. */
  facings: Map<number, 1 | -1>;
  /** Where each on-board unit id's art stands: puppet units from its tile's centre, +y down, its facing already applied - see puppet-loader.ts's artOffset. Falls back to the centre itself when absent (no art loaded yet). */
  artOffsets: Map<number, { x: number; y: number }>;
  /** How much bigger than normal each unit id is drawn, about its tile's centre - only while it pops in as it's deployed (see game-controller.ts's DEPLOY_POP_SCALE). Falls back to 1 when absent. */
  unitScales: Map<number, number>;
  /** How far each on-board unit id an arcing knockback is hopping over is lifted (puppet units) and has spun (radians clockwise) about its position - see hit-reaction.ts's arcingHop. Its auras and health bar go with it. Absent when it isn't hopping. */
  unitHops: Map<number, { lift: number; spin: number }>;
  /** Aura effects to draw on each on-board unit id this frame (buff auras + the knocked-out ring), back-to-front within the unit - see AuraDraw and game-controller.ts's render(). Absent / empty for a unit with no active status. */
  auraPoses: Map<number, AuraDraw[]>;
  /** The puzzle's real board-art image (see game-controller.ts's board-art loading), or null if it failed to load / the puzzle has none - falls back to the flat checkerboard grid (FLAT_CALIBRATION) either way. */
  boardImage: HTMLImageElement | null;
  /** The real move-range tile glow (MovementGrid.png, see game-controller.ts), or null if it failed to load - falls back to a flat blue rect either way. */
  moveHighlightImage: HTMLImageElement | null;
  /** This puzzle's premium/special squares (see PuzzleData.premiumTiles) - each gets its type's overlay art drawn on its tile, under units. */
  premiumTiles: { type: string; x: number; y: number }[];
  /** Loaded overlay image per premium-tile type, keyed by the type lowercased (see game-controller.ts's #loadPremiumTileArt) - a type with no entry draws no overlay. */
  premiumTileImages: Map<string, HTMLImageElement>;
  /** Board tiles a player can deploy a hand tile onto (see PuzzleData.deployZone) - the DeployZone01 chevron marks each currently-empty one; `player` 1's are mirrored to face the opposite way. */
  deployZone: { x: number; y: number; player: number }[];
  /** The deploy-zone chevron marker art (DeployZone01.png, see game-controller.ts), or null if it failed to load - the marker is then simply skipped (no fallback shape). */
  deployZoneImage: HTMLImageElement | null;
  /** "x,y" keys of the deploy tiles that are valid to place on right now (a hand tile is readied and the tile is empty) - drawn with the move-range glow, same as moveRange. Empty when no hand tile is selected. */
  deployTargets: Set<string>;
  /** The tile-rack parapet art (TileRack.png, see game-controller.ts) - the crenellated stone wall + front ledge drawn across the bottom foreground, matching the real game's screen. Null if it failed to load, in which case nothing is drawn there (it's pure scenery, no fallback shape) and the hand below is skipped too (no dock to place it on). */
  tileRackImage: HTMLImageElement | null;
  /** The dock's slots, one entry per slot and null where a tile has been played or swapped away - the row never closes up, see @heroacademy/rules' Rack. */
  hand: Rack;
  /** Whether each `hand` entry is a `<Type>unit` (vs. gear/buff), index-aligned - gear/buff puppet art is authored to float at a unit's hand height, not stand on its feet, so the dock anchors those higher (see render.ts's #drawHandTiles). */
  handIsUnit: boolean[];
  /** Full-health-idle puppet pose for each drawn hand slot, keyed by slot index (0-based, matching `hand`) - see game-controller.ts's render(). A slot with no entry (puppet still loading / failed) just draws nothing. */
  handPoses: Map<number, PuppetPose>;
  /** Which way the hand's tiles face, resting, thrown or dragged: the way the units they deploy into do. The original's view builder flips every piece of player 1's, a rack tile or item too (0x43e2ef, 0x43e458). */
  handFacing: 1 | -1;
  /** The dock tile the player is currently dragging toward the board (see game-controller.ts's #handDrag): its sampled "PickedUp" pose and the canvas-pixel point (the pointer) to draw its feet at. Drawn last, on top of every other layer. Null when nothing is being dragged; its dock slot is then omitted from `handPoses`. */
  handDrag: { pose: PuppetPose; x: number; y: number } | null;
  /** On-board unit id -> its health bar's opacity, 0..1, while it's showing for an HP change or a touch - see game-controller.ts's HealthBarShow. A unit with no entry shows none. */
  healthBarOpacity: Map<number, number>;
  /** Per on-board unit id: the helper icons it's showing. None while nobody's touching the board - see game-controller.ts's #helperIconDraws. */
  helperIcons: Map<number, HelperIconDraw[]>;
  /** All the helper icons' opacity, fading with the touch. */
  helperIconOpacity: number;
  /** Unit id -> hp to actually draw the health bar's main fill at, for a unit mid-drain from a hit's pre-damage value to its post-damage one, or still waiting for the hit to land (see game-controller.ts's #healthBarAnims). Falls back to the unit's own (already-updated) hp when absent. */
  displayHp: Map<number, number>;
  /** Unit id -> the drain's pre-damage hp, i.e. where the yellow trail behind displayHp's shrinking green fill should sit - see HealthBarImages.effect. Falls back to the same value as displayHp (trail hidden under the fill) when absent. */
  effectHp: Map<number, number>;
  /** See HealthBarImages - loaded once by game-controller.ts's #loadHealthBarArt(), not per-unit state. */
  healthBarImages: HealthBarImages;
  /** Unit id -> the share of its health bar, 0..1, that a lowered max HP (the Monk's debuff) took off its end, drawn in HealthBarImages.debuff. A unit with no entry has none. */
  healthBarLoss: Map<number, number>;
  /** The real attack-target reticle (AttackReticle.png, see game-controller.ts) - null only if it failed to load, in which case no reticle is drawn at all (see #drawTargetRing: missing art stays missing rather than being faked). */
  attackTargetRingImage: HTMLImageElement | null;
  /** The real heal-target reticle (HealReticle.png, the green twin of the attack one - see game-controller.ts) - null only if it failed to load, in which case no reticle is drawn at all (see #drawTargetRing). */
  healTargetRingImage: HTMLImageElement | null;
  /** The real ally-ability reticle (AllyReticle01_OutsideRing.png, the binary's "abilityReticle") - null only if it failed to load, in which case no reticle is drawn at all (see #drawTargetRing). */
  allyTargetRingImage: HTMLImageElement | null;
  /** The second attack reticle (AttackReticle2.png, the binary's "attackReticle2"): the red ring with a gold one inside it, for raiseTargets - null only if it failed to load, in which case no reticle is drawn at all (see #drawTargetRing). */
  raiseTargetRingImage: HTMLImageElement | null;
  /** The real blocked-target "no" icon (NO_Symbol.png, see game-controller.ts) - null if it failed to load, falling back to a plain stroked circle+slash. */
  blockedTargetImage: HTMLImageElement | null;
  /** The controller's virtual animation clock (ms) - see game-controller.ts's render()/#animMs. Only consumed here to spin the attack-target reticle (#drawAttackTargetRing); everything else already gets pre-sampled per-frame state instead of raw time. */
  animMs: number;
  /** One-shot VFX puppets with no owning unit, already pose-sampled for this frame - a "power" dock item's `<DeployEffect>` exploding at its impact tile (see game-controller.ts's #castEffects). Empty when none are in flight. */
  castEffects: CastEffectDraw[];
  /** The switch on each SendTrain square - see SwitchDraw. Empty on a board with none. */
  switches: SwitchDraw[];
  /** Trains running this frame - see TrainDraw. Empty the rest of the time. */
  trains: TrainDraw[];
  /** TeleportSwap smoke in the air this frame - see SmokePuffDraw. Empty the rest of the time. */
  smokePuffs: SmokePuffDraw[];
  /** Ranged attacks' flying visuals in progress this frame - see game-controller.ts's #advanceProjectiles. Empty when none are in flight. */
  projectiles: ProjectileDraw[];
  /** Chain attacks' bolts showing this frame - see ChainBoltDraw. */
  chainBolts: ChainBoltDraw[];
  /** Link beams showing this frame - see LinkBeamDraw. */
  linkBeams: LinkBeamDraw[];
  /** Chain bursts and launch flashes showing this frame - see EffectFlashDraw. */
  effectFlashes: EffectFlashDraw[];
  /** Floating damage/heal numbers in flight this frame - see game-controller.ts's #flyouts. Empty when none are showing. */
  flyouts: FlyoutDraw[];
  /** Plus signs floating off healed units this frame - see HealCrossDraw. Empty when none are. */
  healCrosses: HealCrossDraw[];
  /** HealingCross.png, the plus sign `healCrosses` draw - null if it failed to load, in which case none are drawn. */
  healCrossImage: HTMLImageElement | null;
  /** Big attacks' names, and a replayed swap's label, showing this frame - see game-controller.ts's #banners. Empty when none are. */
  banners: BannerDraw[];
  /** The academy door beside the dock - null if its art failed to load (nothing is drawn then, no stand-in). */
  door: DoorDraw | null;
  /** Tiles mid-throw from the door to the dock at the end of a turn. Empty the rest of the time. */
  tileFlights: TileFlightDraw[];
  /** The action-point wheel (bottom-left HUD, also the undo/reset button) - null if its wheel art failed to load, in which case it's neither drawn nor clickable. */
  apWheel: ApWheelDraw | null;
  /** The full-screen white flash (ResetFlash.png) the wheel fires on activation, at this frame's opacity - null when not flashing or the art failed to load. */
  resetFlash: { image: HTMLImageElement; opacity: number } | null;
  /** The buttons along the top of the board. One whose art failed to load isn't in it, and is neither drawn nor clickable (there is no stand-in shape, same as every other missing asset here). */
  hudButtons: HudButtonDraw[];
  /** Submit, bottom right - null on a board with none (anything but an online game's), or when its art didn't load. */
  submitButton?: SubmitButtonDraw | null;
  /** Next Game, in Submit's place - null when it isn't up (and on any board but an online game's). */
  nextGameButton?: NextGameButtonDraw | null;
  /** Rematch, over Submit - null when it isn't up (and on any board but an online game's). */
  rematchButton?: RematchButtonDraw | null;
  /** A turn being played back - null when none is (and on any board but an online game's). */
  replay?: ReplayDraw | null;
  /** The player banners across the top - null when their art failed to load or the puzzle hides them. */
  playerBanner: PlayerBannerDraw | null;
  /** The unit bio cards up this frame: none, one, or a desktop card fading out as the next comes up. */
  unitBios: UnitBioDraw[];
  /** The puzzle script's hint arrow, or null when it isn't showing one (or its art/target couldn't be resolved) - see ArrowDraw. */
  arrow: ArrowDraw | null;
  /** The won/lost celebration puppets, back to front (the burst, then its banner). Empty until the challenge is over. */
  gameOverEffects: GameOverEffectDraw[];
}

/**
 * Draws the board, units, and selection/targeting highlights onto a
 * canvas. The canvas is expected to keep the same 4:3 aspect ratio as the
 * board-art images themselves (every one of them is 1024x768 - see
 * index.html's .board-screen) so the whole image always fits with no
 * cropping and BOARD_CALIBRATION's fractions map directly onto canvas
 * pixels with no separate letterboxing math needed.
 */
export class Renderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  board: Board;
  /** The active calibration's corners, projected through to a canvas-pixel homography - see #setCalibration(). Recomputed whenever the calibration changes (boardImage present or not), not per-tile - the whole board uses one projective transform, same as a real camera would. */
  #homography: Homography;
  /** Whether #homography is BOARD_CALIBRATION (vs FLAT_CALIBRATION) - set by #setCalibration(), read by #gridToCanvas to decide whether BOARD_ROW_SEAM_Y's row correction applies (a real board image's art has it baked in; the flat fallback grid is uniform and shouldn't be bent to match it). */
  #usingBoardCalibration = false;
  /** Where #drawLinkBeams lays out one beam strip - its art and mask - before turning it into place. */
  #linkBeamCanvas = document.createElement("canvas");
  /** The dock's on-screen rect + how many slots are actually filled, cached by #drawTileRack each frame so pixelToHandSlot() can hit-test dock clicks. Null when there's no dock (art not loaded). */
  #dockLayout: {
    x: number;
    y: number;
    w: number;
    h: number;
    filled: boolean[];
    isUnit: boolean[];
  } | null = null;
  /** The action-point wheel art last drawn, cached by #drawApWheel each frame so pixelOnApWheel() can hit-test it. Null when there's no wheel (art not loaded). */
  #apWheelBackground: HTMLImageElement | null = null;
  /** Whether a door was actually drawn on the last frame - pixelOnDoor() only hit-tests one that's on screen. */
  #doorDrawn = false;
  /** Submit's art last drawn, cached by #drawSubmitButton each frame so pixelOnSubmitButton() can hit-test it. Null when there's no button. */
  #submitButtonImage: HTMLImageElement | null = null;
  /** Next Game's art last drawn, cached by #drawNextGameButton each frame so pixelOnNextGameButton() can hit-test it. Null when there's no button. */
  #nextGameButtonImage: HTMLImageElement | null = null;
  /** Rematch's art last drawn, cached by #drawRematchButton each frame so pixelOnRematchButton() can hit-test it. Null when there's no button. */
  #rematchButtonImage: HTMLImageElement | null = null;
  /** Fast-forward's art last drawn, cached by #drawReplay each frame so pixelOnFastForward() can hit-test it. Null when there's no button. */
  #fastForwardImage: HTMLImageElement | null = null;
  /** The top buttons last drawn, cached by #drawHudButtons each frame so pixelToHudButton() can hit-test them. */
  #hudButtons: HudButtonDraw[] = [];
  /** Each side's avatar's size as last drawn (null for none), cached by #drawPlayerBanners each frame so pixelToAvatar() can hit-test them. */
  #avatarSizes: ({ w: number; h: number } | null)[] = [];

  constructor(canvas: HTMLCanvasElement, board: Board) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) throw new Error("2D canvas context unavailable");

    this.canvas = canvas;
    this.ctx = ctx;
    this.board = board;
    this.#homography = this.#toHomography(FLAT_CALIBRATION);
  }

  /** Converts a calibration's fractional corners to a canvas-pixel homography - see computeHomography(). */
  #toHomography(cal: BoardCalibration): Homography {
    const { canvas } = this;
    const toPx = (p: GridPos): GridPos => ({
      x: p.x * canvas.width,
      y: p.y * canvas.height,
    });
    return computeHomography(
      toPx(cal.topLeft),
      toPx(cal.topRight),
      toPx(cal.bottomRight),
      toPx(cal.bottomLeft),
    );
  }

  /** Switches which calibration #gridToCanvas uses - called once per draw() (see there), not per-tile. */
  #setCalibration(cal: BoardCalibration): void {
    this.#homography = this.#toHomography(cal);
    this.#usingBoardCalibration = cal === BOARD_CALIBRATION;
  }

  /**
   * BOARD_ROW_SEAM_Y's measured row-seam y (canvas fraction) for continuous
   * board-row coordinate `gy` (0..board.height), by linear interpolation
   * between its two nearest measured rows - see that constant's comment
   * for why this replaces the homography's own (visibly wrong) y here.
   * Only meaningful when board.height matches what BOARD_ROW_SEAM_Y was
   * measured for (settings.xml's fixed boardHeight=5, i.e. its own
   * `BOARD_ROW_SEAM_Y.length - 1` rows) - returns null otherwise so the
   * caller can fall back to the homography's own y untouched rather than
   * silently interpolating over the wrong number of rows.
   */
  #rowSeamY(gy: number): number | null {
    const rows = BOARD_ROW_SEAM_Y.length - 1;
    if (this.board.height !== rows) return null;
    const clamped = Math.max(0, Math.min(rows, gy));
    const i = Math.min(rows - 1, Math.floor(clamped));
    const frac = clamped - i;
    const y0 = BOARD_ROW_SEAM_Y[i]!;
    const y1 = BOARD_ROW_SEAM_Y[i + 1]!;
    return y0 + (y1 - y0) * frac;
  }

  /**
   * Canvas pixel for grid position (gx,gy), where gx/gy are continuous
   * board-tile coordinates (0,0 = top-left tile's own top-left corner;
   * board.width,board.height = bottom-right tile's bottom-right corner).
   * x projects through the active homography (see #setCalibration/
   * BoardCalibration); y does too unless a real board image's measured
   * row seams (#rowSeamY/BOARD_ROW_SEAM_Y) override it.
   *
   * gy is flipped (row 0 -> the bottom edge, row board.height -> the top)
   * before either projection: puzzle XML's preplace/deployZone y counts
   * rows from the bottom of the board (row 0 nearest the camera), the
   * opposite of this renderer's own top-down convention - confirmed
   * against real puzzles, which otherwise render every unit's row
   * mirrored top-to-bottom.
   */
  #gridToCanvas(gx: number, gy: number): GridPos {
    const flippedGy = this.board.height - gy;
    const pos = applyHomography(
      this.#homography,
      gx / this.board.width,
      flippedGy / this.board.height,
    );
    if (this.#usingBoardCalibration) {
      const rowY = this.#rowSeamY(flippedGy);
      if (rowY !== null) pos.y = rowY * this.canvas.height;
    }
    return pos;
  }

  /** The 4 canvas-pixel corners of tile (x,y) (integer tile indices). */
  #tileQuad(x: number, y: number): Quad {
    return {
      tl: this.#gridToCanvas(x, y),
      tr: this.#gridToCanvas(x + 1, y),
      br: this.#gridToCanvas(x + 1, y + 1),
      bl: this.#gridToCanvas(x, y + 1),
    };
  }

  /** Average side length of tile (x,y)'s quad - a local "tile size in pixels" for scaling puppets/health bars, since a perspective board has no single global tile size (near tiles are bigger on screen than far ones). `x`/`y` are clamped into bounds so a unit fractionally past the board edge mid-animation still gets a sane scale. */
  #localTileSize(x: number, y: number): number {
    const tx = Math.max(0, Math.min(this.board.width - 1, Math.floor(x)));
    const ty = Math.max(0, Math.min(this.board.height - 1, Math.floor(y)));
    const quad = this.#tileQuad(tx, ty);
    return (
      (dist(quad.tl, quad.tr) +
        dist(quad.bl, quad.br) +
        dist(quad.tl, quad.bl) +
        dist(quad.tr, quad.br)) /
      4
    );
  }

  /**
   * @returns which tile a canvas-relative pixel falls in, by testing each
   * tile's real quad (cheap - boards are at most a few dozen tiles).
   * Falls back to the nearest tile center for a click outside every quad
   * (e.g. just off the board's own edge), so this always returns some
   * in-bounds tile the same way the old uniform-grid version did.
   */
  pixelToTile(pixelX: number, pixelY: number): GridPos {
    for (let y = 0; y < this.board.height; y++) {
      for (let x = 0; x < this.board.width; x++) {
        if (pointInQuad(pixelX, pixelY, this.#tileQuad(x, y))) return { x, y };
      }
    }
    let best: GridPos = { x: 0, y: 0 };
    let bestDistSq = Infinity;
    for (let y = 0; y < this.board.height; y++) {
      for (let x = 0; x < this.board.width; x++) {
        const c = this.#gridToCanvas(x + 0.5, y + 0.5);
        const d = (c.x - pixelX) ** 2 + (c.y - pixelY) ** 2;
        if (d < bestDistSq) {
          bestDistSq = d;
          best = { x, y };
        }
      }
    }
    return best;
  }

  /** The canvas pixel at the middle of board tile (`x`, `y`): where a unit's node stands (see re/README.md "Where a unit stands on its tile"). */
  tileCentrePixel(x: number, y: number): GridPos {
    return this.#gridToCanvas(x + 0.5, y + 0.5);
  }

  draw(state: RenderState): void {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.#setCalibration(
      state.boardImage ? BOARD_CALIBRATION : FLAT_CALIBRATION,
    );

    if (state.boardImage) {
      this.#drawBoardImage(state.boardImage);
    } else {
      this.#drawTiles();
      this.#drawGridLines();
    }
    // A train runs over the board's own art, under everything else.
    this.#drawTrains(state);
    // Premium-square overlays are part of the board's own decoration - a
    // unit stands on top of one - so they go down first, under the
    // highlights and everything else.
    this.#drawPremiumTiles(state);
    this.#drawHighlights(state);
    this.#drawDeployZone(state);
    this.#drawSelectionOutline(state);
    // The original puts the banners on the same scene as the units, under
    // them: a top-row unit's head is drawn over the ribbon's bottom edge.
    this.#drawPlayerBanners(state);
    // Drawn after the ground-plane highlights but before any unit, so the
    // player's units stand in front of the parapet (as in the real game's
    // screen) while it still sits over the board's foreground apron. The
    // hand tiles resting in the dock's slots come with it.
    this.#drawTileRack(state);
    // A knocked-out unit stays on screen (playing KnockedOut, then a
    // permanent looping KnockedOutIdle - see game-controller.ts's
    // #currentAnim) rather than vanishing - it's excluded from targeting/
    // occupancy at the rules layer already (unitAt()/enemyUnitsOf()), so
    // there's no gameplay reason to also hide it here.
    //
    // Painter's algorithm, back-to-front: y=0 is the row nearest the
    // camera (see #gridToCanvas's own comment), so it needs to draw last
    // (on top) to correctly occlude farther-back units instead of being
    // hidden behind them - and so its health bar isn't blocked by a unit
    // that's actually behind it. Sorted by visual (mid-move-aware) y, not
    // raw unit.y, so a walking unit's draw order updates smoothly as it
    // crosses rows instead of jumping the instant its logical row changes.
    // A smoke puff's back half joins the same order, just behind whoever
    // shares its row - the original puts it 10 below that unit's z.
    const backToFront = [
      ...state.switches.map((sw) => ({
        y: sw.y,
        order: -1,
        draw: () => this.#drawSwitch(sw),
      })),
      ...state.smokePuffs
        .filter((puff) => puff.layer === "back")
        .map((puff) => ({
          y: puff.y,
          order: -1,
          draw: () => this.#drawSmokePuff(puff),
        })),
      ...state.units.map((unit) => {
        const pos = this.#visualPos(state, unit);
        return {
          y: pos.y,
          order: 0,
          draw: () => {
            const hp = state.displayHp.get(unit.id) ?? unit.hp;
            this.#drawUnit(
              unit,
              state.poses.get(unit.id),
              state.auraPoses.get(unit.id) ?? [],
              pos,
              state.facings.get(unit.id) ?? 1,
              state.artOffsets.get(unit.id) ?? { x: 0, y: 0 },
              state.unitScales.get(unit.id) ?? 1,
              state.unitHops.get(unit.id),
              state.healthBarOpacity.get(unit.id) ?? 0,
              hp,
              state.effectHp.get(unit.id) ?? hp,
              state.healthBarLoss.get(unit.id) ?? 0,
              state.healthBarImages,
              state.unitOpacity.get(unit.id) ?? 1,
              state.helperIcons.get(unit.id) ?? [],
              state.helperIconOpacity,
            );
          },
        };
      }),
      // Among the units at its own depth, as rows: after any unit at the
      // same one, as it's added to the board later.
      ...state.castEffects
        .filter((effect) => !effect.dock && effect.z !== OVER_UNITS)
        .map((effect) => ({
          y: effect.y - effect.z / ROW_Z,
          order: 1,
          draw: () => this.#drawCastEffect(effect),
        })),
    ].sort((a, b) => b.y - a.y || a.order - b.order);
    for (const item of backToFront) item.draw();
    for (const puff of state.smokePuffs) {
      if (puff.layer === "front") this.#drawSmokePuff(puff);
    }
    this.#drawHealCrosses(state);
    this.#drawTargetIcons(state);
    // At z 100 and 101 on the board, over every unit (FUN_004543f0 stands
    // a unit on z 10 x (rows - row) + 10, 60 at most) and what hangs off
    // one, and under the spells (z 500) and the numbers (z 1000).
    this.#drawLinkBeams(state);
    for (const effect of state.castEffects) {
      if (!effect.dock && effect.z === OVER_UNITS) this.#drawCastEffect(effect);
    }
    this.#drawProjectiles(state);
    this.#drawChainBolts(state);
    this.#drawEffectFlashes(state);
    this.#drawFlyouts(state);
    this.#drawBanners(state);
    // HUD over the board, but a dragged dock tile still passes over it.
    this.#drawDoor(state);
    this.#drawTileFlights(state);
    this.#drawApWheel(state);
    this.#drawSubmitButton(state);
    this.#drawNextGameButton(state);
    this.#drawReplay(state);
    this.#drawHandDrag(state);
    this.#drawResetFlash(state);
    // Over the board and its chrome: the celebration is the whole screen's
    // now, and the arrow is pointing *at* that chrome.
    this.#drawGameOverEffects(state);
    // Rematch is over the celebration: at z 1001, its glow at 1002, and
    // the burst at 1000 (0x47a8d3, 0x47a91e; 0xd1704, 0xd1768).
    this.#drawRematchButton(state);
    this.#drawArrow(state);
    // Over the flash too: it covers the whole screen, and a button that
    // blinks out mid-undo would read as having been dismissed.
    this.#drawHudButtons(state);
    // On top of the whole scene: z 10000 for the touch's card (0x4afc78),
    // 40000 for the desktop's (0x48592a).
    for (const bio of state.unitBios) this.#drawUnitBio(bio);
  }

  /**
   * One unit bio card (see UnitBioDraw), the art first and the labels over
   * it: each position is the builder's (FUN_00440e20), in points from the
   * card's top-left corner.
   */
  #drawUnitBio(bio: UnitBioDraw): void {
    const { ctx } = this;
    const { art, content } = bio;
    const px = (points: number) => points * HD_PX_PER_POINT;
    const cardWidth = art.background.naturalWidth;

    ctx.save();
    ctx.globalAlpha = bio.opacity;
    ctx.translate(bio.x, bio.y);
    ctx.scale(bio.scale, bio.scale);
    ctx.translate(-cardWidth / 2, -art.background.naturalHeight / 2);
    ctx.drawImage(art.background, 0, 0);

    // The header's laid out around the portrait: the title and class
    // centred in what's left of the card, the rule starting past it.
    let portraitWidth = px(BIO_NO_PORTRAIT_POINTS);
    if (bio.portrait) {
      portraitWidth = bio.portrait.naturalWidth * BIO_PORTRAIT_SCALE;
      ctx.drawImage(
        bio.portrait,
        px(BIO_INSET_POINTS),
        px(BIO_INSET_POINTS),
        portraitWidth,
        bio.portrait.naturalHeight * BIO_PORTRAIT_SCALE,
      );
    }
    const headerLeft = portraitWidth + px(BIO_INSET_POINTS);
    const headerMid = headerLeft + (cardWidth - headerLeft) / 2;
    if (art.separator) {
      this.#bioPlaceCentre(
        art.separator,
        headerLeft + art.separator.naturalWidth / 2,
        BIO_SEPARATOR_Y_POINTS,
      );
    }
    if (content.kind === "unit") this.#drawUnitBioArt(content, art);

    // The labels, all in the same font with a drop shadow.
    ctx.save();
    this.#setLabelShadow(BIO_TITLE_SHADOW);
    this.#bioLabel(content.name, {
      x: headerMid,
      y: px(BIO_TITLE_Y_POINTS),
      align: "center",
      color: BIO_TITLE_COLOR,
      size: px(BIO_TITLE_FONT_POINTS),
      fit: {
        box: {
          w: BIO_TITLE_BOX_POINTS,
          h: BIO_TITLE_BOX_HEIGHT_POINTS,
        },
        smallest: px(BIO_TITLE_MIN_FONT_POINTS),
        shadow: BIO_TITLE_SHADOW,
      },
    });
    this.#setLabelShadow(BIO_LABEL_SHADOW);
    this.#bioLabel(content.className, {
      x: headerMid,
      y: px(BIO_CLASS_Y_POINTS),
      align: "center",
      color: BIO_CLASS_COLOR,
      size: px(BIO_CLASS_FONT_POINTS),
      fit: {
        box: {
          w: BIO_TITLE_BOX_POINTS,
          h: BIO_CLASS_BOX_HEIGHT_POINTS,
        },
        smallest: px(BIO_CLASS_MIN_FONT_POINTS),
        shadow: BIO_LABEL_SHADOW,
      },
    });
    if (content.kind === "unit") {
      this.#drawUnitBioLabels(content, art);
      this.#bioHelp(
        content.help,
        px(content.footerY),
        BIO_HELP_FONT_POINTS,
        BIO_HELP_BOX_HEIGHT_POINTS,
      );
    } else {
      this.#bioHelp(
        content.help,
        px(BIO_ITEM_HELP_Y_POINTS),
        BIO_ITEM_HELP_FONT_POINTS,
        null,
      );
    }
    ctx.restore();
    ctx.restore();
  }

  /** `img` with its left edge at (`x`, `y`) points on the card, centred down on it. */
  #bioPlaceLeft(img: HTMLImageElement | null, x: number, y: number): void {
    if (img) {
      this.ctx.drawImage(
        img,
        x * HD_PX_PER_POINT,
        y * HD_PX_PER_POINT - img.naturalHeight / 2,
      );
    }
  }

  /** `img` centred on `x` pixels and `y` points on the card. */
  #bioPlaceCentre(img: HTMLImageElement | null, x: number, y: number): void {
    if (img) {
      this.ctx.drawImage(
        img,
        x - img.naturalWidth / 2,
        y * HD_PX_PER_POINT - img.naturalHeight / 2,
      );
    }
  }

  /** The middle of the HP's inset, on the card, in pixels: the bar lies centred in it. */
  #bioInsetMid(art: UnitBioArt): number {
    const inset = art.hpInset;
    return (
      BIO_HP_INSET_X_POINTS * HD_PX_PER_POINT +
      (inset ? inset.naturalWidth / 2 : 0)
    );
  }

  /** A unit card's two range rows, each with its art and where it falls; none if it has no range rows. */
  #bioRangeRows(content: UnitBioContent, art: UnitBioArt) {
    if (!content.ranges) return [];
    return [
      {
        icon: art.rangeIcon,
        tile: art.rangeTile,
        tiles: content.ranges.attack,
        y: content.ranges.y - BIO_RANGE_ROW_OFFSET_POINTS,
      },
      {
        icon: art.moveIcon,
        tile: art.moveTile,
        tiles: content.ranges.move,
        y:
          content.ranges.y -
          BIO_RANGE_ROW_OFFSET_POINTS +
          BIO_RANGE_ROW_GAP_POINTS,
      },
    ];
  }

  /** The art of a unit card's rows, under the header: the HP, the stats, the range squares and the wide rule. */
  #drawUnitBioArt(content: UnitBioContent, art: UnitBioArt): void {
    const { ctx } = this;
    const px = (points: number) => points * HD_PX_PER_POINT;
    const inset = art.hpInset;
    const insetMid = this.#bioInsetMid(art);
    this.#bioPlaceCentre(inset, insetMid, BIO_HP_Y_POINTS);
    this.#bioPlaceLeft(art.hpIcon, BIO_ICON_X_POINTS, BIO_HP_Y_POINTS);
    this.#bioPlaceLeft(art.bullet, BIO_BULLET_X_POINTS, BIO_HP_Y_POINTS);
    if (art.hpBar) {
      const w = art.hpBar.naturalWidth;
      const h = art.hpBar.naturalHeight;
      this.#drawBarFraction(
        art.hpBar,
        insetMid - w / 2,
        px(BIO_HP_Y_POINTS) - h / 2,
        w,
        h,
        content.fill,
        false,
      );
    }

    if (content.attack) {
      const { y, magical } = content.attack;
      this.#bioPlaceLeft(
        magical ? art.magicalDamage : art.physicalDamage,
        BIO_ICON_X_POINTS,
        y,
      );
      this.#bioPlaceLeft(art.bullet, BIO_BULLET_X_POINTS, y);
    }
    const { defenseY } = content;
    this.#bioPlaceLeft(art.defense, BIO_ICON_X_POINTS, defenseY);
    this.#bioPlaceLeft(art.bullet, BIO_BULLET_X_POINTS, defenseY);
    this.#bioPlaceLeft(art.resist, BIO_RESIST_ICON_X_POINTS, defenseY);
    this.#bioPlaceLeft(art.bullet, BIO_RESIST_BULLET_X_POINTS, defenseY);

    // Each range row: its icon, then its squares in a line.
    const rangeIconX = BIO_RANGE_WORD_X_POINTS + BIO_RANGE_ICON_GAP_POINTS;
    const firstTileX = px(rangeIconX + BIO_RANGE_TILE_GAP_POINTS);
    for (const row of this.#bioRangeRows(content, art)) {
      this.#bioPlaceLeft(row.icon, rangeIconX, row.y);
      if (!row.tile) continue;
      for (let i = 0; i < row.tiles.count; i++) {
        ctx.drawImage(
          row.tile,
          firstTileX + i * row.tile.naturalWidth,
          px(row.y) - row.tile.naturalHeight / 2,
        );
      }
    }

    if (art.wideSeparator) {
      this.#bioPlaceCentre(
        art.wideSeparator,
        px(BIO_INSET_POINTS) + art.wideSeparator.naturalWidth / 2,
        content.footerY,
      );
    }
  }

  /** The labels of a unit card's rows. */
  #drawUnitBioLabels(content: UnitBioContent, art: UnitBioArt): void {
    const px = (points: number) => points * HD_PX_PER_POINT;
    const rowLabel = (
      value: BioValue,
      x: number,
      y: number,
      align: CanvasTextAlign = "left",
    ) =>
      this.#bioLabel(value.text, {
        x,
        y: px(y),
        align,
        color: BIO_TONE_COLORS[value.tone],
        size: px(BIO_ROW_FONT_POINTS),
      });

    const inset = art.hpInset;
    const hpMeet =
      this.#bioInsetMid(art) +
      (inset ? inset.naturalWidth : 0) +
      px(BIO_HP_LABEL_MEET_POINTS);
    this.#bioLabel(content.hp, {
      x: hpMeet,
      y: px(BIO_HP_Y_POINTS),
      align: "right",
      color: BIO_TONE_COLORS.plain,
      size: px(BIO_ROW_FONT_POINTS),
    });
    rowLabel(content.maxHp, hpMeet, BIO_HP_Y_POINTS);
    if (content.attack) {
      rowLabel(content.attack.value, px(BIO_LABEL_X_POINTS), content.attack.y);
    }
    rowLabel(content.defense, px(BIO_LABEL_X_POINTS), content.defenseY);
    rowLabel(content.resist, px(BIO_RESIST_LABEL_X_POINTS), content.defenseY);

    if (content.ranges) {
      this.#bioLabel(content.ranges.word, {
        x: px(BIO_RANGE_WORD_X_POINTS),
        y: px(content.ranges.y),
        align: "right",
        color: BIO_TONE_COLORS.plain,
        size: px(BIO_ROW_FONT_POINTS),
        fit: {
          box: {
            w: BIO_RANGE_WORD_BOX_POINTS,
            h: BIO_RANGE_WORD_BOX_HEIGHT_POINTS,
          },
          smallest: px(BIO_RANGE_WORD_MIN_FONT_POINTS),
          shadow: BIO_LABEL_SHADOW,
        },
      });
    }
    const firstTileX = px(
      BIO_RANGE_WORD_X_POINTS +
        BIO_RANGE_ICON_GAP_POINTS +
        BIO_RANGE_TILE_GAP_POINTS,
    );
    for (const row of this.#bioRangeRows(content, art)) {
      this.#bioCount(row.tiles, firstTileX, row.tile, px(row.y));
    }
  }

  /** A range row's count, past its last square - or at where the first would be, with none. */
  #bioCount(
    tiles: BioTiles,
    firstTileX: number,
    tile: HTMLImageElement | null,
    y: number,
  ): void {
    const pastTiles =
      tiles.count > 0 && tile
        ? tiles.count * tile.naturalWidth +
          BIO_RANGE_COUNT_GAP_POINTS * HD_PX_PER_POINT
        : 0;
    this.#bioLabel(tiles.label.text, {
      x: firstTileX + pastTiles,
      y,
      align: "left",
      color: BIO_TONE_COLORS[tiles.label.tone],
      size: BIO_COUNT_FONT_POINTS * HD_PX_PER_POINT,
    });
  }

  /** The help text at `fontPoints`, left-aligned from `top`: centred down a box of `boxPoints` (a unit's), or starting at its top (an item's). */
  #bioHelp(
    text: string,
    top: number,
    fontPoints: number,
    boxPoints: number | null,
  ): void {
    const { ctx } = this;
    const px = (points: number) => points * HD_PX_PER_POINT;
    ctx.font = this.#bioFont(px(fontPoints));
    const { ascent, lineHeight } = this.#bioMetrics(text);
    const lines = wrapBioText(
      text,
      (line) => ctx.measureText(line).width,
      px(BIO_HELP_BOX_WIDTH_POINTS),
    );
    ctx.fillStyle = BIO_TONE_COLORS.plain;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const firstLine =
      boxPoints === null
        ? top
        : top + (px(boxPoints) - lines.length * lineHeight) / 2;
    lines.forEach((line, i) => {
      ctx.fillText(
        line,
        px(BIO_HELP_X_POINTS),
        firstLine + i * lineHeight + ascent,
      );
    });
  }

  /** One line of a bio's text, centred on `y`, optionally shrunk to fit a box, in points, less its shadow (see unit-bio.ts's fitBioFontSize). */
  #bioLabel(
    text: string,
    label: {
      x: number;
      y: number;
      align: CanvasTextAlign;
      color: string;
      size: number;
      fit?: {
        box: { w: number; h: number };
        smallest: number;
        shadow: { x: number; y: number };
      };
    },
  ): void {
    const { ctx } = this;
    const { fit } = label;
    const size = fit
      ? fitBioFontSize(
          text,
          label.size,
          fit.smallest,
          bioLabelBox(
            fit.box.w * HD_PX_PER_POINT,
            fit.box.h * HD_PX_PER_POINT,
            {
              x: fit.shadow.x * HD_PX_PER_POINT,
              y: fit.shadow.y * HD_PX_PER_POINT,
            },
          ),
          (s) => {
            ctx.font = this.#bioFont(s);
            const metrics = ctx.measureText(text);
            return {
              widthOf: (line) => ctx.measureText(line).width,
              ascent: metrics.fontBoundingBoxAscent,
              descent: metrics.fontBoundingBoxDescent,
            };
          },
        )
      : label.size;
    ctx.font = this.#bioFont(size);
    const { ascent, lineHeight } = this.#bioMetrics(text);
    ctx.fillStyle = label.color;
    ctx.textAlign = label.align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, label.x, label.y - lineHeight / 2 + ascent);
  }

  /** The DetailsFont setting (`0x59ee80`, read at 0x405091), the one every label on the card uses. */
  #bioFont(size: number): string {
    return `${size}px "${BANNER_NAME_FONT}", sans-serif`;
  }

  /** The current font's line: a label's box centres its whole line, not its letters. */
  #bioMetrics(text: string): { ascent: number; lineHeight: number } {
    const metrics = this.ctx.measureText(text);
    return {
      ascent: metrics.fontBoundingBoxAscent,
      lineHeight:
        metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent,
    };
  }

  /**
   * Draws each tile the door is throwing back to the rack, arcing from the
   * door's mouth to the slot it's landing in. Skipped when there's no dock
   * to land on (its art didn't load).
   */
  #drawTileFlights(state: RenderState): void {
    if (state.tileFlights.length === 0) return;
    const dock = this.#dockLayout;
    const img = state.tileRackImage;
    if (!dock || !img) return;
    const slotWidth = dock.w / TILE_RACK_SLOT_COUNT;
    const ts = slotWidth * HAND_TILE_SIZE_FRACTION;
    const feetY =
      dock.y + dock.h * (1 - HAND_TILE_FEET_ABOVE_DOCK_BOTTOM_FRACTION);
    // Out of the doorway itself, a little above the door's base.
    const fromX = DOOR_ANCHOR_X + DOOR_COUNT_OFFSET.x;
    const fromY = this.canvas.height - 70;

    for (const flight of state.tileFlights) {
      if (flight.pose.length === 0) continue;
      const p = Math.max(0, Math.min(flight.progress, 1));
      const toX = dock.x + slotWidth * (flight.slot + 0.5);
      // Land exactly where the slot will draw it, or the tile jumps the
      // moment it lands: gear/buff art hovers at hand height rather than
      // standing on its feet, so the dock anchors those higher (see
      // #drawHandTiles). Measured at rack size, not the in-flight size,
      // since the two meet as the tile settles to 1.
      const isUnit = state.handIsUnit[flight.slot] ?? true;
      const toY = isUnit ? feetY : feetY - ts * HAND_NON_UNIT_LIFT_FRACTION;
      const x = fromX + (toX - fromX) * p;
      const straightY = fromY + (toY - fromY) * p;
      // Spun about the tile's middle rather than its anchor, so it tumbles
      // in place instead of swinging around its feet.
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, straightY - flight.lift - ts / 2);
      ctx.rotate(flight.rotation);
      ctx.translate(0, ts / 2);
      this.#drawPuppet(flight.pose, 0, 0, state.handFacing, ts * flight.scale);
      ctx.restore();
    }
  }

  /**
   * Whether a canvas-pixel point is over the door, so a dock tile dragged
   * there can be swapped through it (see DOOR_HIT_BOX). Always false when
   * no door is drawn - art missing, or the puzzle hid the tile chest.
   */
  pixelOnDoor(pixelX: number, pixelY: number): boolean {
    if (!this.#doorDrawn) return false;
    const dx = pixelX - DOOR_ANCHOR_X;
    const dy = pixelY - this.canvas.height;
    return (
      dx >= DOOR_HIT_BOX.left &&
      dx <= DOOR_HIT_BOX.right &&
      dy >= DOOR_HIT_BOX.top &&
      dy <= DOOR_HIT_BOX.bottom
    );
  }

  /** Draws the academy door standing on the canvas's bottom edge, with its deck count on the banner. */
  #drawDoor(state: RenderState): void {
    const door = state.door;
    this.#doorDrawn = door !== null && door.pose.length > 0;
    if (!door || door.pose.length === 0) return;
    const x = DOOR_ANCHOR_X;
    const y = this.canvas.height;
    this.#drawPuppet(door.pose, x, y, 1, DOOR_PUPPET_SCALE);

    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = DOOR_COUNT_COLOR;
    ctx.font = `${DOOR_COUNT_FONT_PX}px "Arial Rounded MT Bold", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      String(door.deckCount),
      x + DOOR_COUNT_OFFSET.x,
      y + DOOR_COUNT_OFFSET.y,
    );
    ctx.restore();
  }

  /** The wheel's canvas-pixel center - see AP_WHEEL_CENTER_POINTS. */
  #apWheelCenter(): GridPos {
    return {
      x: AP_WHEEL_CENTER_POINTS.x * HD_PX_PER_POINT,
      y: this.canvas.height - AP_WHEEL_CENTER_POINTS.y * HD_PX_PER_POINT,
    };
  }

  /**
   * Whether a canvas-pixel point (same space as pixelToTile's args) is on
   * the action-point wheel, so main.ts can route the press there instead
   * of the board. Hit-tests the wheel art's bounding box, as the
   * original's button does (CCRectContainsPoint). Always false with no
   * wheel drawn.
   */
  pixelOnApWheel(pixelX: number, pixelY: number): boolean {
    const bg = this.#apWheelBackground;
    if (!bg) return false;
    const c = this.#apWheelCenter();
    return (
      Math.abs(pixelX - c.x) <= bg.naturalWidth / 2 &&
      Math.abs(pixelY - c.y) <= bg.naturalHeight / 2
    );
  }

  /**
   * The player banners (see PlayerBannerDraw), in the original's order on
   * the scene: both ribbons with their colour over them (z 5), the VS badge
   * and the names (z 6), the bars (z 7), then the numbers (z 8).
   */
  #drawPlayerBanners(state: RenderState): void {
    const banners = state.playerBanner;
    this.#avatarSizes = [];
    if (!banners) return;
    const { ctx } = this;
    const mid = DESIGN_SCREEN_WIDTH / 2;
    const px = (points: number) => points * HD_PX_PER_POINT;
    const u = this.#designScale();
    ctx.save();
    ctx.scale(u, u);

    // Each ribbon is anchored at the middle by its inner end. The left one
    // is mirrored (setFlipX), so its curl is at the far left; its colour,
    // a child lying exactly over it, is mirrored with it.
    const top = px(BANNER_Y_POINTS) - banners.banner.naturalHeight / 2;
    banners.sides.forEach((side, i) => {
      ctx.save();
      ctx.translate(mid, top);
      if (i === 0) ctx.scale(-1, 1);
      ctx.drawImage(banners.banner, 0, 0);
      if (side.tint) ctx.drawImage(side.tint, 0, 0);
      ctx.restore();
    });

    const badge = banners.vsBadge;
    if (badge) {
      ctx.drawImage(
        badge,
        mid - badge.naturalWidth / 2,
        px(VS_BADGE_Y_POINTS) - badge.naturalHeight / 2,
      );
    }

    // The avatars, outside the names: the right one mirrored, so that the
    // two face each other.
    banners.sides.forEach((side, i) => {
      this.#avatarSizes[i] = null;
      if (!side.avatar) return;
      const { picture, tint } = side.avatar;
      const at = BANNER_AVATAR_POINTS[i]!;
      const w = picture.naturalWidth * BANNER_AVATAR_SCALE;
      const h = picture.naturalHeight * BANNER_AVATAR_SCALE;
      this.#avatarSizes[i] = { w, h };
      ctx.save();
      ctx.translate(mid + px(at.x), px(at.y));
      if (i === 1) ctx.scale(-1, 1);
      ctx.drawImage(picture, -w / 2, -h / 2, w, h);
      if (tint) ctx.drawImage(tint, -w / 2, -h / 2, w, h);
      ctx.restore();
    });

    // The names, each in its box from the outer edge, shrinking to fit.
    ctx.save();
    this.#setLabelShadow(BANNER_NAME_SHADOW, u);
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    banners.sides.forEach((side, i) => {
      const font = (size: number) =>
        `${size}px "${BANNER_NAME_FONT}", sans-serif`;
      const size = fitFontSize(
        (s) => {
          ctx.font = font(s);
          return ctx.measureText(side.name).width;
        },
        px(BANNER_NAME_FONT_POINTS),
        px(BANNER_NAME_MIN_FONT_POINTS),
        px(BANNER_NAME_BOX_WIDTH_POINTS),
      );
      ctx.font = font(size);
      ctx.textAlign = i === 0 ? "left" : "right";
      const at = BANNER_NAME_POINTS[i]!;
      ctx.fillText(side.name, mid + px(at.x), px(at.y));
    });
    ctx.restore();

    // The bars: the left fills from its outer (left) end, the right from
    // its outer (right) end. The other pieces are children of the fill,
    // centred on it: the background, the red pulse, then the trail.
    const { background, main, effect, lowWarning } = state.healthBarImages;
    if (main) {
      const w = main.naturalWidth;
      const h = main.naturalHeight;
      banners.sides.forEach((side, i) => {
        const at = BANNER_BAR_POINTS[i]!;
        const x = mid + px(at.x) - (i === 0 ? 0 : w);
        const y = px(at.y);
        const centred = (img: HTMLImageElement) => ({
          x: x + (w - img.naturalWidth) / 2,
          y: y + (h - img.naturalHeight) / 2,
        });
        if (background) {
          const c = centred(background);
          ctx.drawImage(background, c.x, c.y);
        }
        if (lowWarning && side.lowWarning > 0) {
          const c = centred(lowWarning);
          ctx.save();
          ctx.globalAlpha = side.lowWarning;
          ctx.drawImage(lowWarning, c.x, c.y);
          ctx.restore();
        }
        if (effect && side.trail > side.fill) {
          const c = centred(effect);
          this.#drawBarFraction(
            effect,
            c.x,
            c.y,
            effect.naturalWidth,
            effect.naturalHeight,
            side.trail,
            i === 1,
          );
        }
        this.#drawBarFraction(main, x, y, w, h, side.fill, i === 1);
      });
    }

    // The numbers, out from the badge, over the bars' inner ends.
    if (banners.numberOpacity > 0) {
      ctx.save();
      ctx.globalAlpha = banners.numberOpacity;
      this.#setLabelShadow(BANNER_NUMBER_SHADOW, u);
      ctx.fillStyle = BANNER_NUMBER_COLOR;
      ctx.font = `${px(BANNER_NUMBER_FONT_POINTS)}px "${BANNER_NUMBER_FONT}", sans-serif`;
      ctx.textBaseline = "middle";
      banners.sides.forEach((side, i) => {
        const at = BANNER_NUMBER_POINTS[i]!;
        ctx.textAlign = i === 0 ? "right" : "left";
        ctx.fillText(side.number, mid + px(at.x), px(at.y));
      });
      ctx.restore();
    }
    ctx.restore();
  }

  /** How many canvas pixels one pixel of the 1024-wide design screen takes - see DESIGN_SCREEN_WIDTH. */
  #designScale(): number {
    return this.canvas.width / DESIGN_SCREEN_WIDTH;
  }

  /**
   * Sets a label's drop shadow - see BANNER_NAME_SHADOW. A canvas's shadow
   * takes no notice of its scale, so a label drawn under one passes it.
   */
  #setLabelShadow(
    shadow: { x: number; y: number; alpha: number; blur: number },
    scale = 1,
  ): void {
    const { ctx } = this;
    const pxPerPoint = HD_PX_PER_POINT * scale;
    ctx.shadowColor = `rgba(0, 0, 0, ${shadow.alpha})`;
    ctx.shadowOffsetX = shadow.x * pxPerPoint;
    ctx.shadowOffsetY = shadow.y * pxPerPoint;
    ctx.shadowBlur = shadow.blur * pxPerPoint;
  }

  /** Draws the wheel, then the undo arrow, then each gem wedge, then its effects on top - the original's child z-order (arrow 2, gems 3, the stomp's gem 10). */
  #drawApWheel(state: RenderState): void {
    const wheel = state.apWheel;
    this.#apWheelBackground = wheel?.background ?? null;
    if (!wheel) return;
    const { ctx } = this;
    const c = this.#apWheelCenter();
    const bg = wheel.background;
    ctx.drawImage(bg, c.x - bg.naturalWidth / 2, c.y - bg.naturalHeight / 2);
    if (wheel.arrow && wheel.arrowVisible) {
      const a = wheel.arrow;
      ctx.drawImage(
        a,
        c.x + AP_ARROW_OFFSET_POINTS.x * HD_PX_PER_POINT - a.naturalWidth / 2,
        c.y - AP_ARROW_OFFSET_POINTS.y * HD_PX_PER_POINT - a.naturalHeight / 2,
      );
    }
    const gem = wheel.gem;
    if (gem) {
      wheel.gems.forEach((look, i) => {
        if (look.opacity <= 0) return;
        ctx.save();
        ctx.globalAlpha = look.opacity;
        ctx.translate(c.x, c.y);
        ctx.rotate(
          ((AP_GEM_FIRST_ROTATION_DEG + i * AP_GEM_STEP_DEG) * Math.PI) / 180,
        );
        ctx.scale(look.scale, look.scale);
        ctx.drawImage(gem, 0, -gem.naturalHeight);
        ctx.restore();
      });
    }
    for (const effect of wheel.effects) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate((effect.rotationDeg * Math.PI) / 180);
      this.#drawPuppet(
        effect.pose,
        effect.offsetUnits.x,
        effect.offsetUnits.y,
        1,
        PUPPET_UNITS_PER_TILE,
      );
      ctx.restore();
    }
  }

  /**
   * Whose avatar on the banners a canvas-pixel point (same space as
   * pixelToTile's args) is on - side 0's on the left, 1's on the right -
   * or null for neither. The whole picture takes the press, as the
   * original's button does (CCRectContainsPoint, 0x4292b0).
   */
  pixelToAvatar(pixelX: number, pixelY: number): number | null {
    const u = this.#designScale();
    const side = this.#avatarSizes.findIndex((size, i) => {
      if (!size) return false;
      const at = BANNER_AVATAR_POINTS[i]!;
      const x = DESIGN_SCREEN_WIDTH / 2 + at.x * HD_PX_PER_POINT;
      const y = at.y * HD_PX_PER_POINT;
      return (
        Math.abs(pixelX / u - x) <= size.w / 2 &&
        Math.abs(pixelY / u - y) <= size.h / 2
      );
    });
    return side < 0 ? null : side;
  }

  /**
   * The button along the top of the board a canvas-pixel point (same space
   * as pixelToTile's args) is on, so bootstrap.ts can route the press there
   * instead of the board - or null for none. Only a button that's drawn
   * takes one, on its plate (HUD_BUTTON_PLATE).
   */
  pixelToHudButton(pixelX: number, pixelY: number): HudButton | null {
    const u = this.#designScale();
    const plate = HUD_BUTTON_PLATE;
    const hit = this.#hudButtons.find((draw) => {
      const corner = this.#hudButtonCorner(draw);
      const x = pixelX / u - corner.x;
      const y = pixelY / u - corner.y;
      return (
        x >= plate.left &&
        x <= plate.right &&
        y >= plate.top &&
        y <= plate.bottom
      );
    });
    return hit?.button ?? null;
  }

  /**
   * The puzzle script's hint arrow, pointing at whatever the script named.
   * Nothing is drawn for a target this renderer can't place (a wheel whose
   * art didn't load, a rack slot with no rack on screen) - an arrow
   * pointing at empty space would be worse than none.
   */
  #drawArrow(state: RenderState): void {
    const arrow = state.arrow;
    if (!arrow) return;
    const target = this.#arrowTargetPoint(arrow.target);
    if (!target) return;

    // Which way the art has to turn to point this way, and the unit vector
    // pointing back from the target toward where the arrow sits.
    const turns = { Right: 0, Down: 0.25, Left: 0.5, Up: 0.75 };
    const angle = turns[arrow.orientation] * 2 * Math.PI;
    const back = { x: -Math.cos(angle), y: -Math.sin(angle) };
    // ...and how far back it sits right now: a steady drift in and out, so
    // the arrow reads as nudging the player toward the target.
    const bob =
      ARROW_BOB_DISTANCE *
      (1 - Math.cos((arrow.animMs / 1000) * ARROW_BOB_HZ * 2 * Math.PI)) *
      0.5;
    const size = ARROW_DESIGN_SIZE * this.#designScale();
    const distance = ARROW_TARGET_GAP + bob + size / 2;

    const { ctx } = this;
    ctx.save();
    ctx.translate(target.x + back.x * distance, target.y + back.y * distance);
    ctx.rotate(angle);
    ctx.drawImage(arrow.image, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  /** Where a hint arrow's target actually is on the canvas, or null if it isn't on screen this frame. */
  #arrowTargetPoint(target: ArrowTarget): GridPos | null {
    if (target.kind === "apWheel") {
      return this.#apWheelBackground ? this.#apWheelCenter() : null;
    }
    if (target.kind === "tile") {
      return this.#gridToCanvas(target.x + 0.5, target.y + 0.5);
    }
    const dock = this.#dockLayout;
    if (!dock) return null;
    const slotWidth = dock.w / TILE_RACK_SLOT_COUNT;
    return {
      x: dock.x + slotWidth * (target.slot + 0.5),
      y: dock.y + dock.h / 2,
    };
  }

  /**
   * The won/lost celebration: the burst and its banner, each with its
   * CornerOffset point on the middle of the screen, as the original places
   * them (the celebration node at half the window's size, `0xd9ad4` in the
   * iPad binary). These are screen effects, not board ones - nothing about
   * them belongs to a square.
   */
  #drawGameOverEffects(state: RenderState): void {
    const { canvas } = this;
    const pxPerUnit = GAME_OVER_EFFECT_SCALE / PUPPET_UNITS_PER_TILE;
    for (const effect of state.gameOverEffects) {
      if (effect.pose.length === 0) continue;
      this.#drawPuppet(
        effect.pose,
        canvas.width / 2 - effect.corner.x * pxPerUnit,
        canvas.height / 2 - effect.corner.y * pxPerUnit,
        1,
        GAME_OVER_EFFECT_SCALE,
      );
    }
  }

  /** A top button's art's top-left corner on the design screen, from its centre (see HUD_BUTTON_CENTER_POINTS). */
  #hudButtonCorner({ button, image }: HudButtonDraw): GridPos {
    const center = HUD_BUTTON_CENTER_POINTS[button];
    return {
      x: center.x * HD_PX_PER_POINT - image.naturalWidth / 2,
      y: center.y * HD_PX_PER_POINT - image.naturalHeight / 2,
    };
  }

  /** Draws the buttons along the top of the board, each at its art's own size on the design screen. */
  #drawHudButtons(state: RenderState): void {
    const u = this.#designScale();
    this.#hudButtons = state.hudButtons;
    for (const draw of state.hudButtons) {
      const { image } = draw;
      const { x, y } = this.#hudButtonCorner(draw);
      const [w, h] = [image.naturalWidth * u, image.naturalHeight * u];
      this.ctx.drawImage(image, x * u, y * u, w, h);
    }
  }

  /** Submit's art's top-left corner this frame, from its centre (see SUBMIT_CENTER_POINTS). */
  #submitButtonCorner(image: HTMLImageElement): GridPos {
    return {
      x:
        this.canvas.width -
        SUBMIT_CENTER_POINTS.fromRight * HD_PX_PER_POINT -
        image.naturalWidth / 2,
      y:
        this.canvas.height -
        SUBMIT_CENTER_POINTS.fromBottom * HD_PX_PER_POINT -
        image.naturalHeight / 2,
    };
  }

  /** Draws Submit, and its glow over it - see SubmitButtonDraw. */
  #drawSubmitButton(state: RenderState): void {
    const button = state.submitButton ?? null;
    this.#submitButtonImage = button?.image ?? null;
    if (!button) return;
    const { x, y } = this.#submitButtonCorner(button.image);
    this.ctx.drawImage(button.image, x, y);
    if (button.overlay) {
      this.ctx.save();
      this.ctx.globalAlpha = button.overlay.alpha;
      this.ctx.drawImage(button.overlay.image, x, y);
      this.ctx.restore();
    }
  }

  /**
   * Whether a canvas-pixel point is on Submit's plate (SUBMIT_PLATE), so
   * bootstrap.ts can route the press there. Always false with no button
   * drawn.
   */
  pixelOnSubmitButton(pixelX: number, pixelY: number): boolean {
    const image = this.#submitButtonImage;
    if (!image) return false;
    const { x, y } = this.#submitButtonCorner(image);
    return (
      pixelX >= x + SUBMIT_PLATE.left &&
      pixelX <= x + SUBMIT_PLATE.right &&
      pixelY >= y + SUBMIT_PLATE.top &&
      pixelY <= y + SUBMIT_PLATE.bottom
    );
  }

  /** Draws Next Game in Submit's place, its label fitted over it - see NEXT_GAME_FONT. */
  #drawNextGameButton(state: RenderState): void {
    const button = state.nextGameButton ?? null;
    this.#nextGameButtonImage = button?.image ?? null;
    if (!button) return;
    const { x, y } = this.#submitButtonCorner(button.image);
    this.ctx.drawImage(button.image, x, y);
    this.#drawButtonLabel(
      button.image,
      { x, y },
      button.label,
      NEXT_GAME_LABEL_INSET_POINTS,
    );
  }

  /**
   * Fits `label` - its lines and all - over a button's art `image`, with
   * its top-left corner at `corner`, less `inset` points each side and top
   * and bottom: the button's CCLabelTTF, as NEXT_GAME_FONT says.
   */
  #drawButtonLabel(
    image: HTMLImageElement,
    corner: GridPos,
    label: string,
    inset: { x: number; y: number },
  ): void {
    const { ctx } = this;
    const { x, y } = corner;
    const box = {
      w: image.naturalWidth - 2 * inset.x * HD_PX_PER_POINT,
      h: image.naturalHeight - 2 * inset.y * HD_PX_PER_POINT,
    };
    const font = (size: number) => `${size}px "${NEXT_GAME_FONT}", sans-serif`;
    const size = fitBioFontSize(
      label,
      NEXT_GAME_FONT_POINTS * HD_PX_PER_POINT,
      NEXT_GAME_MIN_FONT_POINTS * HD_PX_PER_POINT,
      box,
      (s) => {
        ctx.font = font(s);
        const metrics = ctx.measureText(label);
        return {
          widthOf: (line) => ctx.measureText(line).width,
          ascent: metrics.fontBoundingBoxAscent,
          descent: metrics.fontBoundingBoxDescent,
        };
      },
    );
    ctx.save();
    ctx.font = font(size);
    ctx.fillStyle = NEXT_GAME_LABEL_COLOR;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const metrics = ctx.measureText(label);
    const ascent = metrics.fontBoundingBoxAscent;
    const lineHeight = ascent + metrics.fontBoundingBoxDescent;
    const lines = label.split("\n");
    // Its lines together, centred on the plate's centre.
    const top = y + image.naturalHeight / 2 - (lines.length * lineHeight) / 2;
    lines.forEach((line, i) => {
      ctx.fillText(
        line,
        x + image.naturalWidth / 2,
        top + i * lineHeight + ascent,
      );
    });
    ctx.restore();
  }

  /** `image`'s top-left corner centred on Rematch's spot (REMATCH_CENTER_POINTS), in canvas pixels. */
  #rematchButtonCorner(image: HTMLImageElement): GridPos {
    return {
      x:
        this.canvas.width -
        REMATCH_CENTER_POINTS.fromRight * HD_PX_PER_POINT -
        image.naturalWidth / 2,
      y:
        this.canvas.height -
        REMATCH_CENTER_POINTS.fromBottom * HD_PX_PER_POINT -
        image.naturalHeight / 2,
    };
  }

  /** Draws Rematch over Submit, its label fitted over it, then its glow centred on it. */
  #drawRematchButton(state: RenderState): void {
    const button = state.rematchButton ?? null;
    this.#rematchButtonImage = button?.image ?? null;
    if (!button) return;
    const corner = this.#rematchButtonCorner(button.image);
    this.ctx.drawImage(button.image, corner.x, corner.y);
    this.#drawButtonLabel(
      button.image,
      corner,
      button.label,
      REMATCH_LABEL_INSET_POINTS,
    );
    if (button.overlay) {
      const glow = this.#rematchButtonCorner(button.overlay.image);
      this.ctx.save();
      this.ctx.globalAlpha = button.overlay.alpha;
      this.ctx.drawImage(button.overlay.image, glow.x, glow.y);
      this.ctx.restore();
    }
  }

  /**
   * Whether a canvas-pixel point is on Rematch's plate (REMATCH_PLATE), so
   * bootstrap.ts can route the press there. Always false with no button
   * drawn.
   */
  pixelOnRematchButton(pixelX: number, pixelY: number): boolean {
    const image = this.#rematchButtonImage;
    if (!image) return false;
    const { x, y } = this.#rematchButtonCorner(image);
    return (
      pixelX >= x + REMATCH_PLATE.left &&
      pixelX <= x + REMATCH_PLATE.right &&
      pixelY >= y + REMATCH_PLATE.top &&
      pixelY <= y + REMATCH_PLATE.bottom
    );
  }

  /**
   * Whether a canvas-pixel point is on Next Game's plate (NEXT_GAME_PLATE),
   * so bootstrap.ts can route the press there. Always false with no button
   * drawn.
   */
  pixelOnNextGameButton(pixelX: number, pixelY: number): boolean {
    const image = this.#nextGameButtonImage;
    if (!image) return false;
    const { x, y } = this.#submitButtonCorner(image);
    return (
      pixelX >= x + NEXT_GAME_PLATE.left &&
      pixelX <= x + NEXT_GAME_PLATE.right &&
      pixelY >= y + NEXT_GAME_PLATE.top &&
      pixelY <= y + NEXT_GAME_PLATE.bottom
    );
  }

  /** `image`'s top-left corner with its centre at `center`, in cocos points from the screen's bottom left (doubled into -hd pixels). */
  #cornerAtPoints(
    image: HTMLImageElement,
    center: { x: number; y: number },
  ): GridPos {
    return {
      x: center.x * HD_PX_PER_POINT - image.naturalWidth / 2,
      y:
        this.canvas.height -
        center.y * HD_PX_PER_POINT -
        image.naturalHeight / 2,
    };
  }

  /** Draws a replay's film strip, and fast-forward over it - see ReplayDraw. */
  #drawReplay(state: RenderState): void {
    const replay = state.replay ?? null;
    this.#fastForwardImage = replay?.fastForward ?? null;
    if (!replay) return;
    for (const [image, center] of [
      [replay.bar, REPLAY_BAR_CENTER_POINTS],
      [replay.fastForward, FAST_FORWARD_CENTER_POINTS],
    ] as const) {
      if (!image) continue;
      const { x, y } = this.#cornerAtPoints(image, center);
      this.ctx.drawImage(image, x, y);
    }
  }

  /**
   * Whether a canvas-pixel point is on fast-forward's plate
   * (FAST_FORWARD_PLATE), so bootstrap.ts can route the press there.
   * Always false with no button drawn.
   */
  pixelOnFastForward(pixelX: number, pixelY: number): boolean {
    const image = this.#fastForwardImage;
    if (!image) return false;
    const { x, y } = this.#cornerAtPoints(image, FAST_FORWARD_CENTER_POINTS);
    return (
      pixelX >= x + FAST_FORWARD_PLATE.left &&
      pixelX <= x + FAST_FORWARD_PLATE.right &&
      pixelY >= y + FAST_FORWARD_PLATE.top &&
      pixelY <= y + FAST_FORWARD_PLATE.bottom
    );
  }

  /** The wheel's activation flash, over everything - the original stretches this 16px white square 100x across the whole screen. */
  #drawResetFlash(state: RenderState): void {
    const flash = state.resetFlash;
    if (!flash || flash.opacity <= 0) return;
    const { ctx, canvas } = this;
    ctx.save();
    ctx.globalAlpha = flash.opacity;
    ctx.drawImage(flash.image, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  /**
   * The floating damage/heal numbers, drawn above everything else on the
   * board so a number is never hidden behind a unit standing in front of
   * it. Laid out the way CCLabelBMFont does: pen along the baseline,
   * per-glyph x/yoffset, kerning pairs applied between neighbours, and the
   * whole string centred on the unit's tile.
   */
  #drawFlyouts(state: RenderState): void {
    const { ctx } = this;
    for (const f of state.flyouts) {
      const ts = this.#localTileSize(f.x, f.y);
      // Font pixels -> canvas pixels. FLYOUT_FONT_SCALE is the original's
      // own CCNode::setScale on these labels; the tile-size term keeps a
      // number the same relative size at every board row, the same way
      // every other board-space drawing here is scaled.
      const scale = (ts / PUPPET_UNITS_PER_TILE) * FLYOUT_FONT_SCALE;
      const anchor = this.#gridToCanvas(f.x + 0.5, f.y + (1 - 0.85));
      const baselineY =
        anchor.y -
        ts * (FLYOUT_HEIGHT_ABOVE_FEET + f.rise) +
        f.font.base * scale;
      const left = anchor.x - (measureBitmapText(f.font, f.text) * scale) / 2;

      ctx.save();
      ctx.globalAlpha = f.alpha;
      this.#drawBitmapText(
        f.font,
        f.page,
        f.text,
        left,
        baselineY - f.font.base * scale,
        scale,
      );
      ctx.restore();
    }
  }

  /**
   * The plus signs floating off healed units (see HealCrossDraw), each
   * centred on its point at its own pixel size times its scale. The
   * original adds each to the board one z above its unit; these go over
   * every unit, as the front smoke puffs do.
   */
  #drawHealCrosses(state: RenderState): void {
    const image = state.healCrossImage;
    if (!image) return;
    const { ctx } = this;
    for (const cross of state.healCrosses) {
      const pxPerUnit =
        this.#localTileSize(cross.x, cross.y) / PUPPET_UNITS_PER_TILE;
      const point = this.#unitPoint(cross, cross.offsetPoints.y);
      const x = point.x + cross.offsetPoints.x * HD_PX_PER_POINT * pxPerUnit;
      const width = image.width * pxPerUnit * cross.scale;
      const height = image.height * pxPerUnit * cross.scale;
      ctx.save();
      ctx.globalAlpha = cross.alpha;
      ctx.drawImage(image, x - width / 2, point.y - height / 2, width, height);
      ctx.restore();
    }
  }

  /**
   * A big attack's name, or a swap's label (see BannerDraw), over everything on the board like
   * the damage numbers - the original adds it to the same layer, at z 1000.
   * Centred on the attacker's position - a swap's on the middle of the
   * screen, at the screen's scale - `dropPoints` below it, as a
   * CCLabelBMFont's default (0.5, 0.5) anchor centres it, at the font's own
   * size (no setScale, unlike the numbers' 0.6), then kept
   * BANNER_MARGIN_POINTS inside the screen the way FUN_00483570 clamps it.
   */
  #drawBanners(state: RenderState): void {
    const { ctx } = this;
    for (const b of state.banners) {
      const pxPerUnit = b.over
        ? this.#localTileSize(b.over.x, b.over.y) / PUPPET_UNITS_PER_TILE
        : this.#designScale();
      const center = b.over
        ? this.#unitPoint(b.over, -b.dropPoints)
        : {
            x: ctx.canvas.width / 2,
            y:
              ctx.canvas.height / 2 +
              b.dropPoints * HD_PX_PER_POINT * pxPerUnit,
          };
      const width = measureBitmapText(b.font, b.text) * pxPerUnit;
      const height = b.font.lineHeight * pxPerUnit;
      const margin = BANNER_MARGIN_POINTS * HD_PX_PER_POINT * pxPerUnit;
      const clamp = (v: number, half: number, size: number) =>
        Math.min(Math.max(v, half + margin), size - half - margin);
      const x = clamp(center.x, width / 2, ctx.canvas.width);
      const y = clamp(center.y, height / 2, ctx.canvas.height);

      ctx.save();
      ctx.globalAlpha = b.alpha;
      this.#drawBitmapText(
        b.font,
        b.page,
        b.text,
        x - width / 2,
        y - height / 2,
        pxPerUnit,
      );
      ctx.restore();
    }
  }

  /**
   * `text` in a BMFont, its line's top-left at (`left`, `top`), laid out the
   * way CCLabelBMFont does: pen along the baseline, per-glyph x/yoffset,
   * kerning pairs applied between neighbours. `scale` is canvas pixels per
   * font pixel.
   */
  #drawBitmapText(
    font: BitmapFont,
    page: CanvasImageSource,
    text: string,
    left: number,
    top: number,
    scale: number,
  ): void {
    let penX = left;
    let prev = -1;
    for (const ch of text) {
      // for..of yields whole code points - never undefined.
      const code = ch.codePointAt(0) as number;
      const glyph = font.glyphs.get(code);
      if (glyph) {
        penX += (font.kernings.get(`${prev},${code}`) ?? 0) * scale;
        if (glyph.width > 0 && glyph.height > 0) {
          this.ctx.drawImage(
            page,
            glyph.x,
            glyph.y,
            glyph.width,
            glyph.height,
            penX + glyph.xoffset * scale,
            top + glyph.yoffset * scale,
            glyph.width * scale,
            glyph.height * scale,
          );
        }
        penX += glyph.xadvance * scale;
      }
      prev = code;
    }
  }

  /**
   * Every train running this frame - see TrainDraw - at the scale of the
   * tile it's over, as a projectile is (#drawProjectiles): the remake's
   * own sizing for a puppet, which grows toward the camera. The original
   * draws it at one -hd pixel per unit the whole way (see re/README.md
   * "Where a unit stands on its tile").
   */
  #drawTrains(state: RenderState): void {
    for (const train of state.trains) {
      const from = this.#gridToCanvas(train.column + 0.5, TRAIN_FROM_ROW + 0.5);
      const to = this.#gridToCanvas(train.column + 0.5, TRAIN_TO_ROW + 0.5);
      // How far along it is, in lengths of the run from row 4 to row 0.
      const along =
        -TRAIN_LEAD_IN + (1 + TRAIN_LEAD_IN + TRAIN_RUN_OUT) * train.progress;
      this.#drawPuppet(
        train.pose,
        from.x + (to.x - from.x) * along,
        from.y + (to.y - from.y) * along,
        train.facing,
        this.#localTileSize(
          train.column,
          TRAIN_FROM_ROW + (TRAIN_TO_ROW - TRAIN_FROM_ROW) * along,
        ),
      );
    }
  }

  /** A SendTrain square's switch - see SwitchDraw. */
  #drawSwitch(sw: SwitchDraw): void {
    const at = this.#unitPoint(sw, -SWITCH_DROP_POINTS);
    this.#drawPuppet(sw.pose, at.x, at.y, 1, this.#localTileSize(sw.x, sw.y));
  }

  /** An effect on the board, at its point - see draw() for when: a power's blast over everything, a hit's burst with its row (CastEffectDraw.z). */
  #drawCastEffect(effect: CastEffectDraw): void {
    if (effect.pose.length === 0) return;
    const ts = this.#localTileSize(effect.x, effect.y);
    const at = this.#fromTileCentre(effect, effect.offsetUnits);
    const angle = this.#effectAngle(effect, at);
    if (angle === null) {
      this.#drawPuppet(
        effect.pose,
        at.x,
        at.y,
        effect.facing ?? 1,
        ts * effect.scale,
      );
      return;
    }
    const origin = effect.aimOrigin ?? { x: 0, y: 0 };
    const pxPerUnit = (ts * effect.scale) / PUPPET_UNITS_PER_TILE;
    this.ctx.save();
    this.ctx.translate(at.x, at.y);
    // Shifted so its emitting point sits on the point it's turned about.
    this.ctx.rotate(angle);
    this.#drawPuppet(
      effect.pose,
      -origin.x * pxPerUnit,
      origin.y * pxPerUnit,
      1,
      ts * effect.scale,
    );
    this.ctx.restore();
  }

  /**
   * How far round an effect standing at `at` is turned, or null for one
   * that isn't. Both kinds are authored blowing toward -x - the pyro's
   * flame from its CornerOffset (150, 0) - so, as the original does
   * (0x52c530, in FUN_00432a10 and FUN_004345b0), it's half a turn past
   * the way the shot or the blow goes. A launch aims from its own point;
   * a hit's burst goes by where the two units stand, not by the point
   * above the struck one that it's on.
   */
  #effectAngle(effect: CastEffectDraw, at: GridPos): number | null {
    let from: GridPos;
    let to: GridPos;
    if (effect.aimAt) {
      from = at;
      to = this.#gridToCanvas(effect.aimAt.x, effect.aimAt.y);
    } else if (effect.struckFrom) {
      const centre = { x: 0, y: 0 };
      from = this.#fromTileCentre(effect.struckFrom, centre);
      to = this.#fromTileCentre(effect, centre);
    } else {
      return null;
    }
    return Math.atan2(to.y - from.y, to.x - from.x) + Math.PI;
  }

  /**
   * `offset` puppet units from `tile`'s centre - the original's unit
   * position (#unitPoint) - at that tile's scale: where a unit's art stands
   * (#drawUnit), or one of its bones is.
   */
  #fromTileCentre(tile: GridPos, offset: { x: number; y: number }): GridPos {
    const centre = this.#gridToCanvas(tile.x + 0.5, tile.y + 0.5);
    const pxPerUnit =
      this.#localTileSize(tile.x, tile.y) / PUPPET_UNITS_PER_TILE;
    return {
      x: centre.x + offset.x * pxPerUnit,
      y: centre.y + offset.y * pxPerUnit,
    };
  }

  /**
   * Ranged attacks' flying visuals mid-flight - drawn after cast effects so
   * one passing in front of an exploding power still reads on top of it.
   * Each is placed `p.fraction` of the way along the screen-space line from
   * its launch point to its landing point (see ProjectileDraw),
   * raised by `p.liftUnits` for an Arc one, and drawn centred on its own
   * pivot at the local tile scale - none of the shipped projectile
   * textures ship a translation offset of their own the way a puppet
   * attachment does.
   */
  #drawProjectiles(state: RenderState): void {
    const { ctx } = this;
    for (const p of state.projectiles) {
      const launch = this.#fromTileCentre(
        p.from,
        p.launchOffsetUnits ?? { x: 0, y: 0 },
      );
      const target = this.#unitPoint(p.to, SHOT_LANDING_LIFT_POINTS);
      const f = p.fraction;
      const scale =
        this.#localTileSize(
          p.from.x + 0.5 + (p.to.x - p.from.x) * f,
          p.from.y + 0.5 + (p.to.y - p.from.y) * f,
        ) / PUPPET_UNITS_PER_TILE;
      const rotation =
        p.orient === "spin"
          ? p.spinAngle
          : Math.atan2(target.y - launch.y, target.x - launch.x);

      ctx.save();
      ctx.translate(
        launch.x + (target.x - launch.x) * f,
        launch.y + (target.y - launch.y) * f - p.liftUnits * scale,
      );
      ctx.rotate(rotation);
      ctx.scale(scale, scale);
      ctx.drawImage(p.image, -p.image.width / 2, -p.image.height / 2);
      ctx.restore();
    }
  }

  /**
   * The original's position for `tile`'s unit, raised `liftPoints` cocos
   * points - the point its hits, chain bolts and launch flashes are
   * placed from. That's the tile's centre (FUN_00452880 adds half a tile
   * on both axes - see re/README.md's "Board tile->screen positioning"),
   * which the unit's art hangs from (#drawUnit).
   */
  #unitPoint(tile: GridPos, liftPoints: number): GridPos {
    const node = this.#gridToCanvas(tile.x + 0.5, tile.y + 0.5);
    const pxPerUnit =
      this.#localTileSize(tile.x, tile.y) / PUPPET_UNITS_PER_TILE;
    return { x: node.x, y: node.y - liftPoints * HD_PX_PER_POINT * pxPerUnit };
  }

  /**
   * Link beams - see LinkBeamDraw - the way the original's beam node
   * draws (FUN_00486470): a strip centred between the two ends and turned
   * along them, LINK_BEAM_OVERHANG_POINTS longer at each end, as tall as
   * the art; the art repeated along it at its own width and scrolled
   * through it (a texture matrix of scaleX, with GL_REPEAT), times the mask
   * stretched over the strip, at the beam's opacity. Every beam's first
   * layer goes down before any second one, as their z says. Measured at
   * the midpoint's tile scale, like the chain bolts.
   */
  #drawLinkBeams(state: RenderState): void {
    const { ctx } = this;
    for (const layer of [0, 1]) {
      for (const beam of state.linkBeams) {
        const art = beam.layers[layer];
        if (!art) continue;
        const a = this.#fromTileCentre(beam.from.tile, beam.from.offsetUnits);
        const b = this.#fromTileCentre(beam.to.tile, beam.to.offsetUnits);
        const pxPerUnit =
          this.#localTileSize(
            (beam.from.tile.x + beam.to.tile.x) / 2,
            (beam.from.tile.y + beam.to.tile.y) / 2,
          ) / PUPPET_UNITS_PER_TILE;
        const length =
          Math.hypot(b.x - a.x, b.y - a.y) +
          2 * LINK_BEAM_OVERHANG_POINTS * HD_PX_PER_POINT * pxPerUnit;
        const tileWidth = art.image.width * pxPerUnit;
        const height = art.image.height * pxPerUnit;

        const strip = this.#linkBeamCanvas;
        strip.width = Math.ceil(length);
        strip.height = Math.ceil(height);
        const sctx = strip.getContext("2d")!;
        const scroll = art.scroll - Math.floor(art.scroll);
        for (let x = (scroll - 1) * tileWidth; x < length; x += tileWidth) {
          sctx.drawImage(art.image, x, 0, tileWidth, height);
        }
        if (beam.mask) {
          sctx.globalCompositeOperation = "destination-in";
          sctx.drawImage(beam.mask, 0, 0, length, height);
          sctx.globalCompositeOperation = "source-over";
        }

        ctx.save();
        ctx.globalAlpha = beam.opacity;
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        ctx.drawImage(strip, -length / 2, -height / 2);
        ctx.restore();
      }
    }
  }

  /** Chain attacks' bolts - see ChainBoltDraw. Stretched to CHAIN_LENGTH_SCALE_PER_POINT per point between its two ends, measured at the midpoint's tile scale. */
  #drawChainBolts(state: RenderState): void {
    const { ctx } = this;
    for (const bolt of state.chainBolts) {
      const a = this.#unitPoint(bolt.from, CHAIN_LIFT_POINTS);
      const b = this.#unitPoint(bolt.to, CHAIN_LIFT_POINTS);
      const pxPerUnit =
        this.#localTileSize(
          (bolt.from.x + bolt.to.x) / 2,
          (bolt.from.y + bolt.to.y) / 2,
        ) / PUPPET_UNITS_PER_TILE;
      const points =
        Math.hypot(b.x - a.x, b.y - a.y) / (HD_PX_PER_POINT * pxPerUnit);
      ctx.save();
      ctx.globalAlpha = bolt.opacity;
      ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
      ctx.rotate(
        Math.atan2(b.y - a.y, b.x - a.x) + (bolt.flipped ? Math.PI : 0),
      );
      ctx.scale(
        pxPerUnit * points * CHAIN_LENGTH_SCALE_PER_POINT,
        pxPerUnit * bolt.thickness,
      );
      ctx.drawImage(bolt.image, -bolt.image.width / 2, -bolt.image.height / 2);
      ctx.restore();
    }
  }

  /** Chain bursts and sprite launch flashes - see EffectFlashDraw. */
  #drawEffectFlashes(state: RenderState): void {
    const { ctx } = this;
    for (const flash of state.effectFlashes) {
      const center = flash.anchor === "center";
      const at = this.#unitPoint(flash.at, center ? CHAIN_LIFT_POINTS : 0);
      const pxPerUnit =
        this.#localTileSize(flash.at.x, flash.at.y) / PUPPET_UNITS_PER_TILE;
      const aim = flash.aimAt ? this.#unitPoint(flash.aimAt, 0) : null;
      ctx.save();
      ctx.globalAlpha = flash.opacity;
      ctx.translate(at.x, at.y);
      if (aim) {
        ctx.rotate(
          Math.atan2(aim.y - at.y, aim.x - at.x) +
            (LAUNCH_SPRITE_ROTATION_DEG * Math.PI) / 180,
        );
      }
      ctx.scale(pxPerUnit * flash.scale, pxPerUnit * flash.scale);
      const { width: w, height: h } = flash.image;
      ctx.drawImage(flash.image, center ? -w / 2 : 0, center ? -h / 2 : -h);
      ctx.restore();
    }
  }

  /**
   * The dock tile the player is dragging toward the board - drawn at the
   * pointer, above every other layer so it never disappears behind a unit
   * or the parapet. Scaled to the local tile size under the pointer so it
   * grows into board-unit size as it nears the board (and stays dock-ish
   * out over the rack), and faced like the player's board units.
   */
  #drawHandDrag(state: RenderState): void {
    const drag = state.handDrag;
    if (!drag || drag.pose.length === 0) return;
    const tile = this.pixelToTile(drag.x, drag.y);
    const ts = this.#localTileSize(tile.x, tile.y);
    this.#drawPuppet(drag.pose, drag.x, drag.y, state.handFacing, ts);
  }

  /** The attack reticle/blocked "no" icon, drawn after every unit so they sit on top of unit art instead of behind it (unlike the move-range glow, which stays a ground-plane highlight under everything - see #drawHighlights). */
  #drawTargetIcons(state: RenderState): void {
    for (const target of state.attackTargets) {
      this.#drawTargetRing(state, target, state.attackTargetRingImage);
    }
    for (const target of state.blockedTargets) {
      this.#drawBlockedTargetIcon(state, target);
    }
    for (const target of state.healTargets) {
      this.#drawTargetRing(state, target, state.healTargetRingImage);
    }
    for (const target of state.allyAbilityTargets) {
      this.#drawTargetRing(state, target, state.allyTargetRingImage);
    }
    for (const target of state.raiseTargets) {
      this.#drawTargetRing(state, target, state.raiseTargetRingImage);
    }
    for (const target of [...state.bodyDeployTargets, ...state.lungeTargets]) {
      this.#drawTargetRing(state, target, state.allyTargetRingImage);
    }
  }

  /** One half of a TeleportSwap smoke puff - see SmokePuffDraw, and SMOKE_PUFF_DROP_POINTS for where it sits. Drawn at its -hd art's own size (a pixel per puppet unit, same as a unit's textures) times `scale`. */
  #drawSmokePuff(puff: SmokePuffDraw): void {
    const ts = this.#localTileSize(puff.x, puff.y);
    const pxPerUnit = ts / PUPPET_UNITS_PER_TILE;
    const at = this.#unitPoint(puff, -SMOKE_PUFF_DROP_POINTS);
    const w = puff.image.naturalWidth * pxPerUnit * puff.scale;
    const h = puff.image.naturalHeight * pxPerUnit * puff.scale;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = puff.opacity;
    ctx.drawImage(
      puff.image,
      at.x - w / 2,
      at.y - h * (1 - SMOKE_PUFF_ANCHOR_Y),
      w,
      h,
    );
    ctx.restore();
  }

  /** A unit's draw position - its own x/y, unless a mid-animation override (e.g. walking) is in effect. */
  #visualPos(state: RenderState, unit: Unit): GridPos {
    return state.visualPositions.get(unit.id) ?? { x: unit.x, y: unit.y };
  }

  /**
   * Draws the puzzle's real board art filling the whole canvas exactly -
   * no cover-fit/letterboxing math needed because every board-art image is
   * 1024x768 (4:3) and the canvas is kept at that same aspect ratio (see
   * dom-ui.ts), so this is always an exact fit, never cropped.
   */
  #drawBoardImage(img: HTMLImageElement): void {
    this.ctx.drawImage(img, 0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Draws the tile-rack parapet (TileRack.png) plus the hand tiles resting
   * in its slots, and caches the dock rect for pixelToHandSlot(). Clears
   * that cache (no hittable dock) if the art hasn't loaded.
   */
  #drawTileRack(state: RenderState): void {
    const img = state.tileRackImage;
    if (!img) {
      this.#dockLayout = null;
      return;
    }
    const { x, y, w, h } = this.#tileRackRect(img);
    this.ctx.drawImage(img, x, y, w, h);
    this.#dockLayout = {
      x,
      y,
      w,
      h,
      // Which slots actually hold a tile - an emptied one stays in place
      // and simply isn't hittable until the door refills it.
      filled: Array.from(
        { length: TILE_RACK_SLOT_COUNT },
        (_, slot) => state.hand[slot] != null,
      ),
      isUnit: state.handIsUnit,
    };
    this.#drawHandTiles(state, x, y, w, h);
  }

  /**
   * Which dock slot a canvas-pixel (same space as pixelToTile's args) is
   * over, or null if it's not over a filled slot - so main.ts can route a
   * dock click to the hand instead of the board. Uses the rect #drawTileRack
   * cached on the last frame.
   */
  pixelToHandSlot(pixelX: number, pixelY: number): number | null {
    const dock = this.#dockLayout;
    if (!dock) return null;
    if (
      pixelX < dock.x ||
      pixelX > dock.x + dock.w ||
      pixelY < dock.y ||
      pixelY > dock.y + dock.h
    ) {
      return null;
    }
    const slot = Math.floor(
      (pixelX - dock.x) / (dock.w / TILE_RACK_SLOT_COUNT),
    );
    return dock.filled[slot] === true ? slot : null;
  }

  /**
   * The canvas pixel dock slot `slot`'s piece stands on, by the rect
   * #drawTileRack cached on the last frame: `art` (see puppet-loader.ts's
   * artOffset), at the size the rack draws it, back from where #drawHandTiles
   * puts its art. Null with no rack drawn.
   */
  handSlotPoint(slot: number, art: { x: number; y: number }): GridPos | null {
    const dock = this.#dockLayout;
    if (!dock) return null;
    const slotWidth = dock.w / TILE_RACK_SLOT_COUNT;
    const ts = slotWidth * HAND_TILE_SIZE_FRACTION;
    const scale = ts / PUPPET_UNITS_PER_TILE;
    const feetY =
      dock.y + dock.h * (1 - HAND_TILE_FEET_ABOVE_DOCK_BOTTOM_FRACTION);
    const anchorY =
      dock.isUnit[slot] === false
        ? feetY - ts * HAND_NON_UNIT_LIFT_FRACTION
        : feetY;
    return {
      x: dock.x + slotWidth * (slot + 0.5) - art.x * scale,
      y: anchorY - art.y * scale,
    };
  }

  /**
   * The dock's canvas-pixel rect: the art at its native pixel size,
   * horizontally centered, with its bottom row of pixels flush against the
   * board's own bottom row (y = canvas.height - h, no fudge). Not
   * resampled: the board art shares this same pixel scale and the whole
   * canvas is CSS-fit to the window (see index.html), so drawing 1:1
   * keeps the dock's stonework at the same on-screen density as the
   * board's, letting the browser handle all the window scaling. The art's
   * ~609px width is the settings.xml <tileRackWidth>6</tileRackWidth> tiles
   * it's meant to span.
   */
  #tileRackRect(img: HTMLImageElement): {
    x: number;
    y: number;
    w: number;
    h: number;
  } {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    return { x: (this.canvas.width - w) / 2, y: this.canvas.height - h, w, h };
  }

  /**
   * Lays the hand's puppets (full-health idle pose) into the dock's slots
   * left to right - the dock spans TILE_RACK_SLOT_COUNT even slots across
   * `w`, and only that many hand entries are shown. Unit puppets are drawn
   * feet-down on the front ledge (HAND_TILE_FEET_ABOVE_DOCK_BOTTOM_FRACTION)
   * at a local tile size of HAND_TILE_SIZE_FRACTION slot-widths, facing
   * like the player's board units (handFacing); gear/buff tiles are lifted
   * (HAND_NON_UNIT_LIFT_FRACTION) since their art hovers rather than
   * stands. A slot whose puppet hasn't loaded draws nothing (see
   * RenderState.handPoses).
   */
  #drawHandTiles(
    state: RenderState,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    const slotWidth = w / TILE_RACK_SLOT_COUNT;
    const ts = slotWidth * HAND_TILE_SIZE_FRACTION;
    const feetY = y + h * (1 - HAND_TILE_FEET_ABOVE_DOCK_BOTTOM_FRACTION);
    this.#drawDockEffects(state, true);
    for (let i = 0; i < TILE_RACK_SLOT_COUNT; i++) {
      const pose = state.handPoses.get(i);
      if (!pose || pose.length === 0) continue;
      const isUnit = state.handIsUnit[i] ?? true;
      const anchorY = isUnit ? feetY : feetY - ts * HAND_NON_UNIT_LIFT_FRACTION;
      this.#drawPuppet(
        pose,
        x + slotWidth * (i + 0.5),
        anchorY,
        state.handFacing,
        ts,
      );
    }
    this.#drawDockEffects(state, false);
  }

  /**
   * The effects on dock tiles (CastEffectDraw.dock): each from its slot's
   * piece's point (handSlotPoint), `offsetUnits` puppet units off it, at
   * the dock's tile size - the same place on the tile as on a board unit.
   * Called while the dock is drawn, so its layout is cached.
   */
  #drawDockEffects(state: RenderState, behind: boolean): void {
    const dock = this.#dockLayout!;
    const ts = (dock.w / TILE_RACK_SLOT_COUNT) * HAND_TILE_SIZE_FRACTION;
    const pxPerUnit = ts / PUPPET_UNITS_PER_TILE;
    for (const effect of state.castEffects) {
      if (!effect.dock || effect.z < 0 !== behind) continue;
      const at = this.handSlotPoint(effect.dock.slot, effect.dock.art)!;
      this.#drawPuppet(
        effect.pose,
        at.x + effect.offsetUnits.x * pxPerUnit,
        at.y + effect.offsetUnits.y * pxPerUnit,
        // Never mirrored, whichever way the tile faces: the original flips
        // neither a revive's splashes nor the "+AP".
        1,
        ts * effect.scale,
      );
    }
  }

  #drawTiles(): void {
    const { ctx, board } = this;
    for (let y = 0; y < board.height; y++) {
      for (let x = 0; x < board.width; x++) {
        const quad = this.#tileQuad(x, y);
        ctx.fillStyle = (x + y) % 2 === 0 ? TILE_COLOR_A : TILE_COLOR_B;
        this.#fillQuad(quad);
      }
    }
  }

  /**
   * Draws `img` warped to fill `quad`, via an affine transform mapping the
   * image's own (0,0)/(w,0)/(0,h) corners to the quad's tl/tr/bl - exact
   * for a parallelogram, and a close approximation for our mild
   * perspective trapezoids (br is wherever that affine map puts it,
   * slightly off the quad's real br for a strongly-skewed tile). Needed
   * because canvas 2D has no built-in quad/perspective image draw -
   * splitting into two properly-perspective-correct triangles would be
   * more accurate but isn't worth the complexity for a soft glow overlay.
   * Clipped to the quad's real 4 corners first so that approximation error
   * can only shrink the glow inward, never bleed it past the tile's actual
   * boundary onto a neighboring tile.
   */
  #drawImageInQuad(img: HTMLImageElement, quad: Quad): void {
    const { ctx } = this;
    const { tl, tr, bl } = quad;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    ctx.save();
    this.#clipToQuad(quad);
    ctx.setTransform(
      (tr.x - tl.x) / iw,
      (tr.y - tl.y) / iw,
      (bl.x - tl.x) / ih,
      (bl.y - tl.y) / ih,
      tl.x,
      tl.y,
    );
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  /** Restricts subsequent drawing to `quad`'s real 4 corners - see #drawImageInQuad. Caller must ctx.save()/restore() around this. */
  #clipToQuad(quad: Quad): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(quad.tl.x, quad.tl.y);
    ctx.lineTo(quad.tr.x, quad.tr.y);
    ctx.lineTo(quad.br.x, quad.br.y);
    ctx.lineTo(quad.bl.x, quad.bl.y);
    ctx.closePath();
    ctx.clip();
  }

  #fillQuad(quad: Quad): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(quad.tl.x, quad.tl.y);
    ctx.lineTo(quad.tr.x, quad.tr.y);
    ctx.lineTo(quad.br.x, quad.br.y);
    ctx.lineTo(quad.bl.x, quad.bl.y);
    ctx.closePath();
    ctx.fill();
  }

  #strokeQuad(quad: Quad): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(quad.tl.x, quad.tl.y);
    ctx.lineTo(quad.tr.x, quad.tr.y);
    ctx.lineTo(quad.br.x, quad.br.y);
    ctx.lineTo(quad.bl.x, quad.bl.y);
    ctx.closePath();
    ctx.stroke();
  }

  /** Ground-plane highlights only (the move-range glow) - drawn before units, same as the tiles themselves. Target icons are their own pass (#drawTargetIcons), drawn after every unit so they sit on top instead of behind. */
  #drawHighlights(state: RenderState): void {
    const { ctx } = this;
    const glow = state.moveHighlightImage;
    if (!glow) {
      for (const key of state.moveRange) {
        const [x, y] = key.split(",").map(Number) as [number, number];
        ctx.fillStyle = MOVE_HIGHLIGHT_COLOR;
        this.#fillQuad(this.#tileQuad(x, y));
      }
      return;
    }
    // Every glowing tile at its fade's opacity: the move range, and every
    // tile a readied hand tile can go on wherever it is - the whole board
    // for a spell, the units' own tiles for gear, a buff or the Pulverizer
    // (the glow sits under the unit standing there), the empty deploy-zone
    // tiles for a unit.
    for (const [key, alpha] of state.tileGlow) {
      const [x, y] = key.split(",").map(Number) as [number, number];
      ctx.globalAlpha = alpha;
      this.#drawImageInQuad(glow, this.#tileQuad(x, y));
    }
    ctx.globalAlpha = 1;
  }

  /** Board-tile keys ("x,y") a live unit is currently standing on - for markers that hide under a unit (premium squares, deploy chevrons). */
  #occupiedTileKeys(state: RenderState): Set<string> {
    return new Set(
      state.units
        .filter((u) => !u.knockedOut)
        .map((u) => {
          const p = this.#visualPos(state, u);
          return `${Math.round(p.x)},${Math.round(p.y)}`;
        }),
    );
  }

  /**
   * The premium/special-square overlays (PremiumTile_*.png, one per type
   * from settings.xml): each puzzle premium tile's art centered on its
   * board tile. Drawn as part of the board's own decoration - under the
   * highlights and units - and NOT hidden when a unit stands on it: the
   * square stays a permanent part of the board, the unit just occludes its
   * middle. No-op for a puzzle with none / a type whose art didn't load.
   * The 2x2 stub texture SendTrain ships is skipped rather than drawn as a
   * speck: its square shows its switch instead (see SwitchDraw).
   */
  #drawPremiumTiles(state: RenderState): void {
    for (const { type, x, y } of state.premiumTiles) {
      const img = state.premiumTileImages.get(type.toLowerCase());
      if (!img || img.naturalWidth <= 2) continue;
      this.#drawCenteredInQuad(
        img,
        this.#tileQuad(x, y),
        PREMIUM_TILE_ICON_SCALE,
      );
    }
  }

  /**
   * The deploy-zone markers: the DeployZone01 chevron on every deploy tile
   * that's currently empty (the glow under the ones valid to place on right
   * now is drawn with the other highlights - see #drawHighlights). A
   * `player` 1 tile's chevron is mirrored to face the opposite way, reading
   * as the far side's zone. Ground-plane, drawn with the highlights and
   * before any unit. No-op for a puzzle with no deploy zone.
   */
  #drawDeployZone(state: RenderState): void {
    if (state.deployZone.length === 0) return;
    const occupied = this.#occupiedTileKeys(state);
    for (const { x, y, player } of state.deployZone) {
      const key = `${x},${y}`;
      if (occupied.has(key)) continue;
      const quad = this.#tileQuad(x, y);
      if (state.deployZoneImage) {
        this.#drawCenteredInQuad(
          state.deployZoneImage,
          quad,
          DEPLOY_ZONE_ICON_SCALE,
          player !== 0,
        );
      }
    }
  }

  /** Draws `img` centered in `quad` at `scale` of the quad's mean edge length, keeping the image's aspect ratio - for tile markers that shouldn't fill the whole tile the way #drawImageInQuad does. `mirror` flips it horizontally about the tile center. */
  #drawCenteredInQuad(
    img: HTMLImageElement,
    quad: Quad,
    scale: number,
    mirror = false,
  ): void {
    const cx = (quad.tl.x + quad.tr.x + quad.br.x + quad.bl.x) / 4;
    const cy = (quad.tl.y + quad.tr.y + quad.br.y + quad.bl.y) / 4;
    const tile =
      (dist(quad.tl, quad.tr) +
        dist(quad.bl, quad.br) +
        dist(quad.tl, quad.bl) +
        dist(quad.tr, quad.br)) /
      4;
    const w = tile * scale;
    const h = w * (img.naturalHeight / img.naturalWidth);
    const { ctx } = this;
    if (mirror) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    }
  }

  /**
   * A slowly-spinning target reticle centred TARGET_ICON_LIFT_POINTS above
   * `target`'s position - see ATTACK_TARGET_RING_SCALE/_SPIN_SPEED. `image` is
   * the red AttackReticle.png for an attack target, the green
   * HealReticle.png for a heal/revive one (identical shape and size, only
   * the colour differs), and the gold AllyReticle01_OutsideRing.png for an
   * ally-ability one. Deliberately draws NOTHING when `image` is null:
   * the art is shipped with the game, so a null here means it genuinely
   * failed to load and that should be visible (and fixed), not papered over
   * with a stand-in shape.
   */
  #drawTargetRing(
    state: RenderState,
    target: Unit,
    image: HTMLImageElement | null,
  ): void {
    if (!image) return;
    const pos = this.#visualPos(state, target);
    const ts = this.#localTileSize(pos.x, pos.y);
    const { x: centerX, y: centerY } = this.#unitPoint(
      pos,
      TARGET_ICON_LIFT_POINTS,
    );
    // The original shows every reticle through one sprite, swapping its
    // frame (FUN_0043f210), so each draws at its own art's size - the gold
    // ally ring comes out a little wider than the attack/heal pair.
    const reference = state.attackTargetRingImage ?? image;
    const size =
      ts *
      ATTACK_TARGET_RING_SCALE *
      (image.naturalWidth / reference.naturalWidth);
    const { ctx } = this;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((state.animMs / 1000) * ATTACK_TARGET_RING_SPIN_SPEED);
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  /** The "no" icon (NO_Symbol.png) over an enemy that's in range but blocked (by line of sight) - pulses steadily instead of the attack reticle's spin, matching the reference art. */
  #drawBlockedTargetIcon(state: RenderState, target: Unit): void {
    const pos = this.#visualPos(state, target);
    const ts = this.#localTileSize(pos.x, pos.y);
    const { x: centerX, y: centerY } = this.#unitPoint(
      pos,
      TARGET_ICON_LIFT_POINTS,
    );
    const pulse =
      1 +
      BLOCKED_TARGET_PULSE_AMPLITUDE *
        Math.sin((state.animMs / 1000) * BLOCKED_TARGET_PULSE_SPEED);
    const size = ts * BLOCKED_TARGET_ICON_SCALE * pulse;
    const { ctx } = this;

    if (state.blockedTargetImage) {
      ctx.drawImage(
        state.blockedTargetImage,
        centerX - size / 2,
        centerY - size / 2,
        size,
        size,
      );
    } else {
      ctx.save();
      ctx.strokeStyle = "#e2493d";
      ctx.lineWidth = Math.max(2, ts * 0.04);
      ctx.beginPath();
      ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
      ctx.moveTo(centerX - size / 2, centerY + size / 2);
      ctx.lineTo(centerX + size / 2, centerY - size / 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Flat-checkerboard-only grid lines - skipped when real board art is shown (the art already draws its own tile boundaries; overlaying an independent grid on top would just be visual noise, and this project's own calibration isn't pixel-perfect enough to double as a precise debug overlay anyway). */
  #drawGridLines(): void {
    const { ctx, board } = this;
    ctx.strokeStyle = GRID_LINE_COLOR;
    ctx.lineWidth = 1;
    for (let y = 0; y < board.height; y++) {
      for (let x = 0; x < board.width; x++) {
        this.#strokeQuad(this.#tileQuad(x, y));
      }
    }
  }

  #drawSelectionOutline(state: RenderState): void {
    const { selectedUnit } = state;
    if (!selectedUnit) return;
    const pos = this.#visualPos(state, selectedUnit);
    const { ctx } = this;
    ctx.strokeStyle = SELECTED_OUTLINE_COLOR;
    ctx.lineWidth = 3;
    this.#strokeQuad(this.#tileQuad(Math.round(pos.x), Math.round(pos.y)));
  }

  #drawUnit(
    unit: Unit,
    pose: PuppetPose | undefined,
    auraDraws: AuraDraw[],
    pos: GridPos,
    facing: 1 | -1,
    /** Where the art stands from the tile's centre - see RenderState.artOffsets. */
    art: { x: number; y: number },
    /** See RenderState.unitScales. */
    size: number,
    /** See RenderState.unitHops. */
    hop: { lift: number; spin: number } | undefined,
    /** The health bar's opacity: 0 draws none. */
    healthBarOpacity: number,
    hp: number,
    effectHp: number,
    /** See RenderState.healthBarLoss. */
    healthBarLoss: number,
    healthBarImages: HealthBarImages,
    /** 0..1 - below 1 only while teleporting (see RenderState.unitOpacity); the health bar waits until it's solid again. */
    opacity: number,
    helperIcons: HelperIconDraw[],
    helperIconOpacity: number,
  ): void {
    if (opacity <= 0) return;
    const ts = this.#localTileSize(pos.x, pos.y);
    // The art stands `art` from the tile's centre, the original's unit
    // position - see puppet-loader.ts's artOffset - and each aura its own
    // `at`. All of it is sized about that centre, the point the original's
    // node scales about.
    const origin = this.#fromTileCentre(pos, {
      x: art.x * size,
      y: art.y * size,
    });
    const artTs = ts * size;
    // The health bar still floats off the feet anchor the art used to
    // stand on: horizontally centered on the tile, vertically near its
    // near/bottom edge (0.85 of the way down); expressed in continuous grid
    // coordinates so it still works mid-move and inside a perspective-warped
    // tile. Passed as 1-0.85 (not 0.85) because #gridToCanvas mirrors its gy
    // argument (see that method's own comment) - mirroring a point 0.85
    // of the way through a row lands it 0.15 of the way through the
    // (correctly row-swapped) tile that now renders there, not 0.85.
    const feet = this.#gridToCanvas(pos.x + 0.5, pos.y + (1 - 0.85));

    const drawAura = (aura: AuraDraw) => {
      if (aura.pose.length === 0) return;
      const at = this.#fromTileCentre(pos, {
        x: aura.at.x * size,
        y: aura.at.y * size,
      });
      const { ctx } = this;
      ctx.save();
      if (aura.squash) {
        const toPx = artTs / PUPPET_UNITS_PER_TILE;
        const cx = at.x + aura.squash.about.x * toPx;
        const cy = at.y + aura.squash.about.y * toPx;
        ctx.translate(cx, cy);
        ctx.scale(aura.squash.x, aura.squash.y);
        ctx.translate(-cx, -cy);
      }
      this.#drawPuppet(aura.pose, at.x, at.y, facing, artTs);
      ctx.restore();
    };
    // Painter's order within the unit: negative-zOrder auras behind the
    // sprite, then the sprite, then the rest on top - each group by
    // ascending zOrder. A fading unit takes its auras with it.
    const byZ = [...auraDraws].sort((a, b) => a.zOrder - b.zOrder);
    // Mid-hop, the whole unit - its auras and health bar too, all children
    // of its node in the original - is lifted and turned about its position.
    this.ctx.save();
    if (hop) {
      const centre = this.#fromTileCentre(pos, { x: 0, y: 0 });
      this.ctx.translate(
        centre.x,
        centre.y - (hop.lift * ts) / PUPPET_UNITS_PER_TILE,
      );
      this.ctx.rotate(hop.spin);
      this.ctx.translate(-centre.x, -centre.y);
    }
    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    for (const aura of byZ) if (aura.zOrder < 0) drawAura(aura);

    if (pose && pose.length > 0) {
      this.#drawPuppet(pose, origin.x, origin.y, facing, artTs);
    }

    for (const aura of byZ) if (aura.zOrder >= 0) drawAura(aura);
    this.ctx.restore();

    if (healthBarOpacity > 0 && opacity >= 1) {
      this.ctx.save();
      this.ctx.globalAlpha = healthBarOpacity;
      this.#drawHealthBar(
        unit,
        feet.x,
        feet.y,
        ts,
        hp,
        effectHp,
        healthBarLoss,
        healthBarImages,
      );
      this.ctx.restore();
    }

    // Children of the unit's node like the bar, above it: z 2000 (0x43fe76)
    // to its 1000 (0x43e8bc). Their art isn't mirrored (see helperIconOffset).
    if (helperIcons.length > 0 && opacity >= 1) {
      this.ctx.save();
      this.ctx.globalAlpha = helperIconOpacity;
      for (const icon of helperIcons) {
        const at = this.#fromTileCentre(pos, {
          x: icon.at.x * size,
          y: icon.at.y * size,
        });
        this.#drawPuppet(icon.pose, at.x, at.y, 1, artTs * icon.scale);
      }
      this.ctx.restore();
    }
    this.ctx.restore();
  }

  /** Real unit art: each part is one sprite, positioned/rotated per its animation-sampled bone transform. `facing` mirrors the whole puppet left/right around its own anchor - the art is authored facing right (+x), so -1 flips it. `ts` is this unit's local tile size in pixels (see #localTileSize) - nearer tiles draw bigger, matching the board's own perspective. */
  #drawPuppet(
    pose: PuppetPose,
    anchorX: number,
    anchorY: number,
    facing: 1 | -1,
    ts: number,
  ): void {
    const { ctx } = this;
    const scale = ts / PUPPET_UNITS_PER_TILE;

    for (const part of pose) {
      ctx.save();
      // Multiplied in, not assigned: a whole unit can be fading too (a
      // teleport - see #drawUnit).
      if (part.alpha < 1) ctx.globalAlpha *= part.alpha;
      ctx.translate(anchorX, anchorY);
      ctx.scale(facing * scale, scale);
      for (const op of part.ops) {
        if (op.op === "translate") ctx.translate(op.x, op.y);
        else if (op.op === "rotate") ctx.rotate(op.radians);
        else ctx.scale(op.sx, op.sy);
      }
      ctx.drawImage(part.image, 0, 0);
      ctx.restore();
    }
  }

  /** Draws `img` clipped to its own left `fraction` - or its right, `fromRight`, for a bar that fills right to left (a CCProgressTimer of type 3) - both source-sampled and destination-sized by that same fraction, so a gradient/highlight in the art keeps its proportions instead of a partial sample getting stretched back out to full width. The shared draw for every bar's fill and trail. */
  #drawBarFraction(
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number,
    fraction: number,
    fromRight = false,
  ): void {
    const f = Math.max(0, Math.min(1, fraction));
    if (f <= 0) return;
    const sourceWidth = img.naturalWidth * f;
    this.ctx.drawImage(
      img,
      fromRight ? img.naturalWidth - sourceWidth : 0,
      0,
      sourceWidth,
      img.naturalHeight,
      fromRight ? x + w - w * f : x,
      y,
      w * f,
      h,
    );
  }

  #drawHealthBar(
    unit: Unit,
    anchorX: number,
    anchorY: number,
    ts: number,
    hp: number,
    effectHp: number,
    loss: number,
    images: HealthBarImages,
  ): void {
    const { ctx } = this;
    const barWidth = ts * 0.7;
    const barHeight = barWidth / HEALTH_BAR_ASPECT;
    const barX = anchorX - barWidth / 2;
    const barY = anchorY - ts * HEALTH_BAR_HEIGHT_ABOVE_FEET;

    // Against the max HP with only what raises it: the original's fill is
    // the HP fraction times the max HP over that (FUN_00486eb0's
    // maxPercent, stored by FUN_0042a050 at 0x42a0ef and its three twins),
    // so the Monk's debuff doesn't stretch it - its share shows at the
    // end instead.
    const maxHp = maxHpOf(unit, true);
    const healthFraction = Math.max(0, hp / maxHp);
    const effectFraction = Math.max(0, effectHp / maxHp);

    if (images.background) {
      ctx.drawImage(images.background, barX, barY, barWidth, barHeight);
    } else {
      ctx.fillStyle = "#12151a";
      ctx.fillRect(barX, barY, barWidth, barHeight);
    }

    // The yellow "just lost" trail sits behind the main fill at the drain's
    // pre-damage width, so it shows through the gap while the fill itself
    // drains down to the post-damage width - see RenderState.effectHp.
    // effectFraction equals healthFraction outside a drain, so this is
    // fully covered by the fill drawn after it and never actually visible.
    if (effectFraction > healthFraction) {
      if (images.effect) {
        this.#drawBarFraction(
          images.effect,
          barX,
          barY,
          barWidth,
          barHeight,
          effectFraction,
        );
      } else {
        ctx.fillStyle = "#e8d24a";
        ctx.fillRect(barX, barY, barWidth * effectFraction, barHeight);
      }
    }

    // The real art only has one low-health warning tone (a swap, not a
    // 3-tier gradient like the old placeholder colors), so mid-health still
    // reads as green until it crosses into that same low band.
    const lowHealth = healthFraction <= 0.25;
    const fillImage = lowHealth ? images.lowWarning : images.main;
    if (fillImage) {
      this.#drawBarFraction(
        fillImage,
        barX,
        barY,
        barWidth,
        barHeight,
        healthFraction,
      );
    } else {
      ctx.fillStyle = lowHealth
        ? "#e2493d"
        : healthFraction > 0.5
          ? "#5cd65c"
          : "#e0c23c";
      ctx.fillRect(barX, barY, barWidth * healthFraction, barHeight);
    }

    // The share a lowered max took, over the fill from the bar's far end:
    // the HP_Debuff progress timer, stretched to the main bar's size and
    // filling the other way (FUN_004868a0 at 0x486d4c-0x486e81, set to
    // 100 - maxPercent at 0x487098-0x4870c0).
    if (loss > 0 && images.debuff) {
      this.#drawBarFraction(
        images.debuff,
        barX,
        barY,
        barWidth,
        barHeight,
        loss,
        true,
      );
    }
  }
}
