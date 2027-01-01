/**
 * Pantheon Chronicle — Grid A* Pathfinding & Strict Elevation Collision System
 * - Blocks walls, buildings, trees, water, wells, and elevation drops (|Δh| > MAX_STEP_HEIGHT)
 * - Characters can ONLY climb/descend terraces via designated stairs / ramps
 * - Shared by WASD movement (smooth axis sliding), Click-to-Move A*, and Wandering NPCs
 */

export interface RectObstacle {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface CircleObstacle {
  x: number;
  z: number;
  r: number;
}

export interface NavGridConfig {
  worldW: number;
  worldD: number;
  minZ: number;
  maxZ: number;
  cellSize?: number;
  maxStepHeight?: number;
  getGroundY: (x: number, z: number) => number;
  rectObstacles: RectObstacle[];
  circleObstacles: CircleObstacle[];
}

export interface GridPoint {
  x: number;
  z: number;
}

const DIRS_8: Array<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

export class NavGrid {
  readonly cellSize: number;
  readonly maxStepHeight: number;
  readonly cols: number;
  readonly rows: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  private readonly walkable: Uint8Array;
  private readonly heights: Float32Array;
  private readonly getGroundY: (x: number, z: number) => number;
  private readonly rectObstacles: RectObstacle[];
  private readonly circleObstacles: CircleObstacle[];

  constructor(cfg: NavGridConfig) {
    this.cellSize = cfg.cellSize ?? 0.65;
    this.maxStepHeight = cfg.maxStepHeight ?? 0.48;
    this.minX = -cfg.worldW / 2 + 1.6;
    this.maxX = cfg.worldW / 2 - 1.6;
    this.minZ = cfg.minZ;
    this.maxZ = cfg.maxZ;
    this.getGroundY = cfg.getGroundY;
    this.rectObstacles = cfg.rectObstacles;
    this.circleObstacles = cfg.circleObstacles;

    this.cols = Math.max(8, Math.ceil((this.maxX - this.minX) / this.cellSize));
    this.rows = Math.max(8, Math.ceil((this.maxZ - this.minZ) / this.cellSize));
    this.walkable = new Uint8Array(this.cols * this.rows);
    this.heights = new Float32Array(this.cols * this.rows);

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const { x, z } = this.cellToWorld(c, r);
        const idx = r * this.cols + c;
        this.heights[idx] = this.getGroundY(x, z);
        this.walkable[idx] = this.isPointClear(x, z) ? 1 : 0;
      }
    }
  }

  private idx(c: number, r: number): number {
    return r * this.cols + c;
  }

  private inBounds(c: number, r: number): boolean {
    return c >= 0 && c < this.cols && r >= 0 && r < this.rows;
  }

  worldToCell(x: number, z: number): { c: number; r: number } {
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor((x - this.minX) / this.cellSize)));
    const r = Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.minZ) / this.cellSize)));
    return { c, r };
  }

  cellToWorld(c: number, r: number): GridPoint {
    return {
      x: this.minX + (c + 0.5) * this.cellSize,
      z: this.minZ + (r + 0.5) * this.cellSize,
    };
  }

  isPointClear(x: number, z: number): boolean {
    if (x < this.minX || x > this.maxX || z < this.minZ || z > this.maxZ) {
      return false;
    }
    for (const o of this.rectObstacles) {
      if (Math.abs(x - o.x) <= o.halfW && Math.abs(z - o.z) <= o.halfD) {
        return false;
      }
    }
    for (const c of this.circleObstacles) {
      const dx = x - c.x;
      const dz = z - c.z;
      if (dx * dx + dz * dz <= c.r * c.r) {
        return false;
      }
    }
    return true;
  }

  /** Continuous movement guard for WASD: enforces obstacle clearance AND strict elevation step limit (|Δh| <= maxStepHeight). */
  canMoveDirect(fromX: number, fromZ: number, toX: number, toZ: number): boolean {
    if (!this.isPointClear(toX, toZ)) return false;
    const hFrom = this.getGroundY(fromX, fromZ);
    const hTo = this.getGroundY(toX, toZ);
    if (Math.abs(hTo - hFrom) > this.maxStepHeight) return false;

    // Sample midpoint for fast dash steps so players cannot tunnel over a thin cliff lip
    const midX = (fromX + toX) * 0.5;
    const midZ = (fromZ + toZ) * 0.5;
    const hMid = this.getGroundY(midX, midZ);
    if (Math.abs(hMid - hFrom) > this.maxStepHeight || Math.abs(hTo - hMid) > this.maxStepHeight) {
      return false;
    }
    return true;
  }

  /** Smooth WASD slide resolution: tries full step, then X-only slide, then Z-only slide. */
  resolveStep(curX: number, curZ: number, nextX: number, nextZ: number): GridPoint {
    if (this.canMoveDirect(curX, curZ, nextX, nextZ)) {
      return { x: nextX, z: nextZ };
    }
    if (Math.abs(nextX - curX) > 1e-4 && this.canMoveDirect(curX, curZ, nextX, curZ)) {
      return { x: nextX, z: curZ };
    }
    if (Math.abs(nextZ - curZ) > 1e-4 && this.canMoveDirect(curX, curZ, curX, nextZ)) {
      return { x: curX, z: nextZ };
    }
    return { x: curX, z: curZ };
  }

  private canStepCell(c1: number, r1: number, c2: number, r2: number): boolean {
    if (!this.inBounds(c2, r2)) return false;
    const i1 = this.idx(c1, r1);
    const i2 = this.idx(c2, r2);
    if (!this.walkable[i2]) return false;
    if (Math.abs(this.heights[i2] - this.heights[i1]) > this.maxStepHeight) return false;

    // Prevent diagonal corner cutting around obstacles or cliff drops
    if (c1 !== c2 && r1 !== r2) {
      const ia = this.idx(c2, r1);
      const ib = this.idx(c1, r2);
      if (!this.walkable[ia] || !this.walkable[ib]) return false;
      if (
        Math.abs(this.heights[ia] - this.heights[i1]) > this.maxStepHeight ||
        Math.abs(this.heights[ib] - this.heights[i1]) > this.maxStepHeight
      ) {
        return false;
      }
    }
    return true;
  }

  private snapToWalkable(c: number, r: number): { c: number; r: number } | null {
    if (this.inBounds(c, r) && this.walkable[this.idx(c, r)]) return { c, r };
    for (let rad = 1; rad <= 7; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.abs(dc) !== rad && Math.abs(dr) !== rad) continue;
          const nc = c + dc;
          const nr = r + dr;
          if (this.inBounds(nc, nr) && this.walkable[this.idx(nc, nr)]) {
            return { c: nc, r: nr };
          }
        }
      }
    }
    return null;
  }

  /** 8-directional A* search respecting obstacles & terrace stairs/elevation constraints. */
  findPath(startX: number, startZ: number, goalX: number, goalZ: number): GridPoint[] {
    const startRaw = this.worldToCell(startX, startZ);
    const goalRaw = this.worldToCell(goalX, goalZ);
    const start = this.snapToWalkable(startRaw.c, startRaw.r);
    const goal = this.snapToWalkable(goalRaw.c, goalRaw.r);
    if (!start || !goal) return [];
    if (start.c === goal.c && start.r === goal.r) {
      return this.canMoveDirect(startX, startZ, goalX, goalZ) ? [{ x: goalX, z: goalZ }] : [];
    }

    const total = this.cols * this.rows;
    const gScore = new Float32Array(total);
    gScore.fill(Infinity);
    const fScore = new Float32Array(total);
    fScore.fill(Infinity);
    const cameFrom = new Int32Array(total);
    cameFrom.fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    const startIdx = this.idx(start.c, start.r);
    const goalIdx = this.idx(goal.c, goal.r);
    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(goal.c - start.c, goal.r - start.r);

    const open: number[] = [startIdx];
    inOpen[startIdx] = 1;

    let bestIdx = startIdx;
    let bestH = fScore[startIdx];
    let iterations = 0;

    while (open.length > 0 && iterations < 2400) {
      iterations++;
      // Find lowest fScore in open list
      let minPos = 0;
      let cur = open[0];
      let minF = fScore[cur];
      for (let i = 1; i < open.length; i++) {
        const cand = open[i];
        if (fScore[cand] < minF) {
          minF = fScore[cand];
          cur = cand;
          minPos = i;
        }
      }
      open[minPos] = open[open.length - 1];
      open.pop();
      inOpen[cur] = 0;
      closed[cur] = 1;

      if (cur === goalIdx) {
        bestIdx = cur;
        break;
      }

      const cc = cur % this.cols;
      const cr = (cur - cc) / this.cols;
      const hCur = Math.hypot(goal.c - cc, goal.r - cr);
      if (hCur < bestH) {
        bestH = hCur;
        bestIdx = cur;
      }

      for (const [dc, dr, stepCost] of DIRS_8) {
        const nc = cc + dc;
        const nr = cr + dr;
        if (!this.canStepCell(cc, cr, nc, nr)) continue;
        const nIdx = this.idx(nc, nr);
        if (closed[nIdx]) continue;
        const tentativeG = gScore[cur] + stepCost;
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = cur;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + Math.hypot(goal.c - nc, goal.r - nr);
          if (!inOpen[nIdx]) {
            open.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }

    const rawPath: GridPoint[] = [];
    let trace = bestIdx;
    while (trace !== -1 && trace !== startIdx) {
      const c = trace % this.cols;
      const r = (trace - c) / this.cols;
      rawPath.push(this.cellToWorld(c, r));
      trace = cameFrom[trace];
    }
    rawPath.reverse();
    if (rawPath.length === 0) return [];

    // Light path smoothing (skip redundant collinear cells when direct LOS is clear)
    const smoothed: GridPoint[] = [];
    let prevX = startX;
    let prevZ = startZ;
    let i = 0;
    while (i < rawPath.length) {
      let furthest = i;
      for (let j = Math.min(rawPath.length - 1, i + 4); j > i; j--) {
        if (this.hasLineOfSight(prevX, prevZ, rawPath[j].x, rawPath[j].z)) {
          furthest = j;
          break;
        }
      }
      smoothed.push(rawPath[furthest]);
      prevX = rawPath[furthest].x;
      prevZ = rawPath[furthest].z;
      i = furthest + 1;
    }
    return smoothed;
  }

  private hasLineOfSight(x0: number, z0: number, x1: number, z1: number): boolean {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(2, Math.ceil(dist / (this.cellSize * 0.5)));
    let px = x0;
    let pz = z0;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const nx = x0 + (x1 - x0) * t;
      const nz = z0 + (z1 - z0) * t;
      if (!this.canMoveDirect(px, pz, nx, nz)) return false;
      px = nx;
      pz = nz;
    }
    return true;
  }

  /** Pick a random walkable point for wandering NPCs */
  pickRandomWalkableNear(originX: number, originZ: number, radius = 8): GridPoint | null {
    for (let tries = 0; tries < 24; tries++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 2.0 + Math.random() * Math.max(2, radius - 2);
      const tx = originX + Math.cos(ang) * dist;
      const tz = originZ + Math.sin(ang) * dist;
      if (this.isPointClear(tx, tz)) {
        return { x: tx, z: tz };
      }
    }
    return null;
  }
}
