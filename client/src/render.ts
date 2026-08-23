import type { Board, GridPos, Unit } from "@heroacademy/rules";
import type { PuppetPose } from "./puppet-loader.js";

const PLAYER_FILL_COLOR = ["#4a6cf7", "#e2493d"];
const PLAYER_BORDER_COLOR = ["#2f4bc4", "#b5352b"];
const TILE_COLOR_A = "#2b303c";
const TILE_COLOR_B = "#262b36";
const MOVE_HIGHLIGHT_COLOR = "rgba(120, 170, 255, 0.35)";
const ATTACK_HIGHLIGHT_COLOR = "rgba(255, 90, 90, 0.35)";
const GRID_LINE_COLOR = "#3a3f4b";
const SELECTED_OUTLINE_COLOR = "#ffd75e";
// Puppet coordinate units -> canvas pixels. Puppets are ~100-130 units
// tall (Puppet.sizeY); this picks a divisor that fits that height inside
// a tile. Chosen visually, not reverse-engineered - tune if art over/
// undersizes the tile once real puppets are on screen.
const PUPPET_UNITS_PER_TILE = 150;
// Puppet-space (+Y-up) height above a unit's own draw anchor the KO
// stars-ring effect is drawn at. settings.xml's own
// <Aura type="KnockedOut"><OffsetY>15</OffsetY> sits the ring right at
// head height (see KO01.PuppetAnim's BoneMain); nudged up further from
// there so it clears the head instead of overlapping it.
const KO_AURA_OFFSET_Y = 30;

/** Everything the renderer needs to draw one frame, owned by GameController. */
export interface RenderState {
  units: Unit[];
  /** "x,y" keys the selected unit can move to */
  moveRange: Set<string>;
  attackTargets: Unit[];
  selectedUnit: Unit | null;
  /** Current animation pose per on-board unit id - see puppet-loader.ts. Falls back to a placeholder circle when a unit has no entry. */
  poses: Map<number, PuppetPose>;
  /** Where to actually draw each unit id (board-tile coordinates, can be fractional mid-move) - falls back to the unit's own x/y when absent. */
  visualPositions: Map<number, GridPos>;
  /** Which way each on-board unit id is currently facing: 1 = right (+x, unflipped art), -1 = left (mirrored). Falls back to 1 when absent. */
  facings: Map<number, 1 | -1>;
  /** Current knocked-out stars-ring effect pose per on-board unit id - see settings.xml's <Aura type="KnockedOut">. Absent for a unit that isn't knocked out. */
  auraPoses: Map<number, PuppetPose>;
  /** The puzzle's real board-art image (see game-controller.ts's board-art loading), or null if it failed to load / the puzzle has none - falls back to the flat checkerboard (#drawTiles) either way. */
  boardImage: HTMLImageElement | null;
}

/** Draws the board, units, and selection/targeting highlights onto a canvas. */
export class Renderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  board: Board;
  tileSize: number;

  constructor(canvas: HTMLCanvasElement, board: Board) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) throw new Error("2D canvas context unavailable");

    this.canvas = canvas;
    this.ctx = ctx;
    this.board = board;
    this.tileSize = canvas.width / board.width;
  }

  /** @returns top-left pixel of tile (x,y) */
  tileTopLeft(x: number, y: number): GridPos {
    return { x: x * this.tileSize, y: y * this.tileSize };
  }

  /** @returns which tile a canvas-relative pixel falls in */
  pixelToTile(pixelX: number, pixelY: number): GridPos {
    return { x: Math.floor(pixelX / this.tileSize), y: Math.floor(pixelY / this.tileSize) };
  }

  draw(state: RenderState): void {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (state.boardImage) this.#drawBoardImage(state.boardImage);
    else this.#drawTiles();
    this.#drawHighlights(state);
    this.#drawGridLines();
    this.#drawSelectionOutline(state);
    // A knocked-out unit stays on screen (playing KnockedOut, then a
    // permanent looping KnockedOutIdle - see game-controller.ts's
    // #currentAnim) rather than vanishing - it's excluded from targeting/
    // occupancy at the rules layer already (unitAt()/enemyUnitsOf()), so
    // there's no gameplay reason to also hide it here.
    for (const unit of state.units) {
      this.#drawUnit(
        unit,
        state.poses.get(unit.id),
        state.auraPoses.get(unit.id),
        this.#visualPos(state, unit),
        state.facings.get(unit.id) ?? 1,
      );
    }
  }

  /** A unit's draw position - its own x/y, unless a mid-animation override (e.g. walking) is in effect. */
  #visualPos(state: RenderState, unit: Unit): GridPos {
    return state.visualPositions.get(unit.id) ?? { x: unit.x, y: unit.y };
  }

  /**
   * Cover-fits the puzzle's real board art behind the grid, in place of
   * the flat checkerboard. The XML's own `gridOffsetX`/`gridOffsetY` (see
   * types.ts's BoardArt) aren't applied - they position the grid within
   * the art using the original engine's own pixel-per-tile scale for that
   * art, which isn't reverse-engineered (the art image's pixel dimensions
   * don't divide evenly into the board's tile count, e.g. GameBoard03 is
   * 1024x768 for a 9x5 grid, so tiles aren't square in art-pixel space -
   * there's extra background beyond the playable grid, sized by an
   * unknown constant). Same "picked visually, not reverse-engineered"
   * category as PUPPET_UNITS_PER_TILE above - this just centers and
   * scales the whole image to fill the canvas instead.
   */
  #drawBoardImage(img: HTMLImageElement): void {
    const { ctx, canvas } = this;
    const scale = Math.max(
      canvas.width / img.naturalWidth,
      canvas.height / img.naturalHeight,
    );
    const drawWidth = img.naturalWidth * scale;
    const drawHeight = img.naturalHeight * scale;
    ctx.drawImage(
      img,
      (canvas.width - drawWidth) / 2,
      (canvas.height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );
  }

  #drawTiles(): void {
    const { ctx, board } = this;
    for (let y = 0; y < board.height; y++) {
      for (let x = 0; x < board.width; x++) {
        const { x: px, y: py } = this.tileTopLeft(x, y);
        ctx.fillStyle = (x + y) % 2 === 0 ? TILE_COLOR_A : TILE_COLOR_B;
        ctx.fillRect(px, py, this.tileSize, this.tileSize);
      }
    }
  }

  #drawHighlights(state: RenderState): void {
    const { ctx } = this;
    for (const key of state.moveRange) {
      const [x, y] = key.split(",").map(Number);
      const { x: px, y: py } = this.tileTopLeft(x, y);
      ctx.fillStyle = MOVE_HIGHLIGHT_COLOR;
      ctx.fillRect(px, py, this.tileSize, this.tileSize);
    }
    for (const target of state.attackTargets) {
      const { x: px, y: py } = this.tileTopLeft(target.x, target.y);
      ctx.fillStyle = ATTACK_HIGHLIGHT_COLOR;
      ctx.fillRect(px, py, this.tileSize, this.tileSize);
    }
  }

  #drawGridLines(): void {
    const { ctx, board, canvas } = this;
    ctx.strokeStyle = GRID_LINE_COLOR;
    ctx.lineWidth = 1;
    for (let x = 0; x <= board.width; x++) {
      ctx.beginPath();
      ctx.moveTo(x * this.tileSize, 0);
      ctx.lineTo(x * this.tileSize, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= board.height; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * this.tileSize);
      ctx.lineTo(canvas.width, y * this.tileSize);
      ctx.stroke();
    }
  }

  #drawSelectionOutline(state: RenderState): void {
    const { selectedUnit } = state;
    if (!selectedUnit) return;
    const { ctx } = this;
    const pos = this.#visualPos(state, selectedUnit);
    const { x: px, y: py } = this.tileTopLeft(pos.x, pos.y);
    ctx.strokeStyle = SELECTED_OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 1.5, py + 1.5, this.tileSize - 3, this.tileSize - 3);
  }

  #drawUnit(
    unit: Unit,
    pose: PuppetPose | undefined,
    auraPose: PuppetPose | undefined,
    pos: GridPos,
    facing: 1 | -1,
  ): void {
    const { x: px, y: py } = this.tileTopLeft(pos.x, pos.y);
    const ts = this.tileSize;
    const anchorX = px + ts / 2;
    const anchorY = py + ts * 0.92;

    if (pose && pose.length > 0) {
      this.#drawPuppet(pose, anchorX, anchorY, facing);
    } else {
      this.#drawPlaceholder(unit, px, py, ts);
    }
    if (auraPose && auraPose.length > 0) {
      const scale = ts / PUPPET_UNITS_PER_TILE;
      this.#drawPuppet(
        auraPose,
        anchorX,
        anchorY - KO_AURA_OFFSET_Y * scale,
        facing,
      );
    }
    this.#drawHealthBar(unit, px, py, ts);
  }

  /** Real unit art: each part is one sprite, positioned/rotated per its animation-sampled bone transform. `facing` mirrors the whole puppet left/right around its own anchor - the art is authored facing right (+x), so -1 flips it. */
  #drawPuppet(
    pose: PuppetPose,
    anchorX: number,
    anchorY: number,
    facing: 1 | -1,
  ): void {
    const { ctx } = this;
    const scale = this.tileSize / PUPPET_UNITS_PER_TILE;

    for (const part of pose) {
      ctx.save();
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

  /** Fallback for a unit type with no puppet loaded yet (or a fetch failure) - a colored circle with a 2-letter label, same as before puppet art existed. */
  #drawPlaceholder(unit: Unit, tileX: number, tileY: number, ts: number): void {
    const { ctx } = this;
    const centerX = tileX + ts / 2;
    const centerY = tileY + ts / 2 - 6;
    const radius = ts * 0.32;

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = PLAYER_FILL_COLOR[unit.player] ?? "#888";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PLAYER_BORDER_COLOR[unit.player] ?? "#555";
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.round(ts * 0.22)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(unit.typeName.slice(0, 2).toUpperCase(), centerX, centerY + 1);
  }

  #drawHealthBar(unit: Unit, tileX: number, tileY: number, tileSize: number): void {
    const { ctx } = this;
    const barWidth = tileSize * 0.7;
    const barHeight = 5;
    const barX = tileX + (tileSize - barWidth) / 2;
    const barY = tileY + tileSize - 12;

    ctx.fillStyle = "#12151a";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    const healthFraction = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = healthFraction > 0.5 ? "#5cd65c" : healthFraction > 0.25 ? "#e0c23c" : "#e2493d";
    ctx.fillRect(barX, barY, barWidth * healthFraction, barHeight);
  }
}
