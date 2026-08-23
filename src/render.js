// @ts-check

/** @typedef {import('./model.js').GameState} GameState */
/** @typedef {import('./model.js').Unit} Unit */
/** @typedef {import('./types.js').GridPos} GridPos */

const PLAYER_FILL_COLOR = ["#4a6cf7", "#e2493d"];
const PLAYER_BORDER_COLOR = ["#2f4bc4", "#b5352b"];
const TILE_COLOR_A = "#2b303c";
const TILE_COLOR_B = "#262b36";
const MOVE_HIGHLIGHT_COLOR = "rgba(120, 170, 255, 0.35)";
const ATTACK_HIGHLIGHT_COLOR = "rgba(255, 90, 90, 0.35)";
const GRID_LINE_COLOR = "#3a3f4b";
const SELECTED_OUTLINE_COLOR = "#ffd75e";

/** Draws the board, units, and selection/targeting highlights onto a canvas. */
export class Renderer {
  /** @param {HTMLCanvasElement} canvas @param {GameState} state */
  constructor(canvas, state) {
    const ctx = canvas.getContext("2d");
    if (ctx === null) throw new Error("2D canvas context unavailable");

    this.canvas = canvas;
    this.ctx = ctx;
    this.state = state;
    this.tileSize = canvas.width / state.board.width;
  }

  /** @param {number} x @param {number} y @returns {GridPos} top-left pixel of tile (x,y) */
  tileTopLeft(x, y) {
    return { x: x * this.tileSize, y: y * this.tileSize };
  }

  /** @param {number} pixelX @param {number} pixelY @returns {GridPos} which tile a canvas-relative pixel falls in */
  pixelToTile(pixelX, pixelY) {
    return { x: Math.floor(pixelX / this.tileSize), y: Math.floor(pixelY / this.tileSize) };
  }

  draw() {
    const { ctx, state, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.#drawTiles();
    this.#drawHighlights();
    this.#drawGridLines();
    this.#drawSelectionOutline();
    for (const unit of state.units) {
      if (!unit.knockedOut) this.#drawUnit(unit);
    }
  }

  #drawTiles() {
    const { ctx, state } = this;
    for (let y = 0; y < state.board.height; y++) {
      for (let x = 0; x < state.board.width; x++) {
        const { x: px, y: py } = this.tileTopLeft(x, y);
        ctx.fillStyle = (x + y) % 2 === 0 ? TILE_COLOR_A : TILE_COLOR_B;
        ctx.fillRect(px, py, this.tileSize, this.tileSize);
      }
    }
  }

  #drawHighlights() {
    const { ctx, state } = this;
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

  #drawGridLines() {
    const { ctx, state, canvas } = this;
    ctx.strokeStyle = GRID_LINE_COLOR;
    ctx.lineWidth = 1;
    for (let x = 0; x <= state.board.width; x++) {
      ctx.beginPath();
      ctx.moveTo(x * this.tileSize, 0);
      ctx.lineTo(x * this.tileSize, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= state.board.height; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * this.tileSize);
      ctx.lineTo(canvas.width, y * this.tileSize);
      ctx.stroke();
    }
  }

  #drawSelectionOutline() {
    const { selectedUnit } = this.state;
    if (!selectedUnit) return;
    const { ctx } = this;
    const { x: px, y: py } = this.tileTopLeft(selectedUnit.x, selectedUnit.y);
    ctx.strokeStyle = SELECTED_OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 1.5, py + 1.5, this.tileSize - 3, this.tileSize - 3);
  }

  /** @param {Unit} unit */
  #drawUnit(unit) {
    const { ctx } = this;
    const ts = this.tileSize;
    const { x: px, y: py } = this.tileTopLeft(unit.x, unit.y);
    const centerX = px + ts / 2;
    const centerY = py + ts / 2 - 6;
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

    this.#drawHealthBar(unit, px, py, ts);
  }

  /** @param {Unit} unit @param {number} tileX @param {number} tileY @param {number} tileSize */
  #drawHealthBar(unit, tileX, tileY, tileSize) {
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
