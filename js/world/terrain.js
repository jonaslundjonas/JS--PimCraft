import { CHUNK_SIZE, SEA_LEVEL, WORLD_BOTTOM } from '../config.js';
import { ID } from './blocks.js';

// Pure functions of the seed: the same seed always gives the same world.
// Worlds from old saves keep generation 1. Never change how a generation
// looks, or saves no longer line up: add a new one instead.
export const NEWEST = 2;

export function createTerrain(seed, generation = NEWEST) {
    return generation >= 2 ? new Terrain(seed) : new OldTerrain(seed);
}

class BaseTerrain {
    constructor(seed) {
        this.seed = { x: seed.x, z: seed.z };
    }

    isTree(x, z) {
        const sx = x + this.seed.x;
        const sz = z + this.seed.z;
        const val = Math.sin(sx * 12.9898 + sz * 78.233) * 43758.5453;
        return val - Math.floor(val) < 0.017;
    }

    treeHeight(x, z) {
        return 3 + (Math.abs(x * z) % 3);
    }

    treeLog() { return ID.wood; }

    // Repeatable random number 0..1 for a position.
    random(x, y, z, salt) {
        let h = Math.imul(x + this.seed.x, 374761393) ^ Math.imul(y, 668265263)
              ^ Math.imul(z + this.seed.z, 1274126177) ^ Math.imul(salt, 1442695041);
        h = Math.imul(h ^ (h >>> 13), 1103515245);
        h = Math.imul(h ^ (h >>> 16), 2246822519);
        return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
    }
}

// Generation 1: rolling hills, no water, solid underground.
class OldTerrain extends BaseTerrain {
    generation = 1;

    height(x, z) {
        const sx = x + this.seed.x;
        const sz = z + this.seed.z;
        const h1 = Math.sin(sx / 25) * Math.cos(sz / 25) * 6;
        const h2 = Math.sin(sx / 8) * Math.cos(sz / 8) * 2;
        const h3 = Math.sin(sx / 2) * Math.sin(sz / 3) * 0.5;
        return Math.floor(h1 + h2 + h3);
    }

    surface(x, z) { return this.height(x, z); }

    fill(chunk) {
        const { x0, z0 } = chunk;
        for (let x = x0; x < x0 + CHUNK_SIZE; x++) {
            for (let z = z0; z < z0 + CHUNK_SIZE; z++) {
                const top = this.height(x, z);
                for (let y = WORLD_BOTTOM; y <= top; y++) chunk.fill(x, y, z, this.groundBlock(x, y, z, top));
            }
        }
    }

    groundBlock(x, y, z, top) {
        if (y === top) return ID.grass;
        if (y > top - 4) return ID.dirt;
        if (y < -30 && this.random(x, y, z, 1) < 0.05) return ID.stone_black;
        if (y < -10 && this.random(x, y, z, 2) < 0.05) return ID.stone_dark;
        return ID.stone;
    }
}

const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const CELL = 4;                         // caves are worked out every 4 blocks and smoothed between
const LAVA_LEVEL = WORLD_BOTTOM + 5;
const VEINS = [                         // block, chance, only below this height
    ['diamond_ore', 0.004, -30], ['gold_ore', 0.007, -20], ['crystal', 0.0025, -12],
    ['iron_ore', 0.012, 4], ['coal_ore', 0.016, 40], ['gravel', 0.012, 0]
];

// Generation 2: lakes, beaches, mountains with snow, caves, ores and deep lava.
class Terrain extends BaseTerrain {
    generation = 2;

    constructor(seed) {
        super(seed);
        this.columns = new Map();
    }

    // Smooth noise, -1..1.
    noise2(x, z, salt) {
        const x0 = Math.floor(x), z0 = Math.floor(z);
        const tx = smooth(x - x0), tz = smooth(z - z0);
        return mix(mix(this.lattice(x0, salt, z0), this.lattice(x0 + 1, salt, z0), tx),
            mix(this.lattice(x0, salt, z0 + 1), this.lattice(x0 + 1, salt, z0 + 1), tx), tz) * 2 - 1;
    }

    noise3(x, y, z, salt) {
        const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
        const tx = smooth(x - x0), ty = smooth(y - y0), tz = smooth(z - z0);
        const low = y0 * 31 + salt, high = low + 31;
        return mix(
            mix(mix(this.lattice(x0, low, z0), this.lattice(x0 + 1, low, z0), tx),
                mix(this.lattice(x0, low, z0 + 1), this.lattice(x0 + 1, low, z0 + 1), tx), tz),
            mix(mix(this.lattice(x0, high, z0), this.lattice(x0 + 1, high, z0), tx),
                mix(this.lattice(x0, high, z0 + 1), this.lattice(x0 + 1, high, z0 + 1), tx), tz), ty) * 2 - 1;
    }

    lattice(x, y, z) {
        let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177)
              ^ Math.imul(this.seed.x + 17, 1597334677) ^ Math.imul(this.seed.z + 91, 3812015801);
        h = Math.imul(h ^ (h >>> 13), 1103515245);
        h = Math.imul(h ^ (h >>> 16), 2246822519);
        return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
    }

    // Height of the ground, which can be the bottom of a lake.
    height(x, z) {
        const key = (x + 4194304) * 8388608 + (z + 4194304);
        const known = this.columns.get(key);
        if (known !== undefined) return known;
        if (this.columns.size > 60000) this.columns.clear();

        const land = this.noise2(x / 74, z / 74, 1) * 0.7 + this.noise2(x / 33, z / 33, 2) * 0.3;
        const bumps = this.noise2(x / 13, z / 13, 3);
        const peaks = Math.max(0, this.noise2(x / 120, z / 120, 4) - 0.2) * Math.max(0, this.noise2(x / 38, z / 38, 5) + 0.6);
        let h = 5 + land * 17 + bumps * 1.6 + peaks * 34;
        if (h < SEA_LEVEL) h = SEA_LEVEL + (h - SEA_LEVEL) * 0.8;       // gentle shores
        h = Math.floor(Math.max(-15, h));
        this.columns.set(key, h);
        return h;
    }

    // What you see from above: the ground, or the water on top of it.
    surface(x, z) { return Math.max(this.height(x, z), SEA_LEVEL); }

    isTree(x, z) {
        const h = this.height(x, z);
        if (h <= SEA_LEVEL + 1 || h > 19) return false;
        // Forests and open fields.
        const forest = this.noise2(x / 45, z / 45, 6);
        return this.random(x, 0, z, 20) < 0.005 + Math.max(0, forest + 0.2) * 0.055 && !this.isCave(x, h, z);
    }

    treeHeight(x, z) { return 3 + Math.floor(this.random(x, 1, z, 21) * 4); }
    treeLog(x, z) { return this.noise2(x / 60, z / 60, 7) > 0.25 ? ID.birch : ID.wood; }

    topBlock(x, h, z) {
        if (h <= SEA_LEVEL + 1) return h < SEA_LEVEL - 5 ? ID.clay : ID.sand;
        if (h > 23) return ID.snow;
        if (h > 19) return ID.snow_grass;
        return ID.grass;
    }

    groundBlock(x, y, z, h) {
        if (y === h) return this.topBlock(x, h, z);
        if (y > h - 4) return h <= SEA_LEVEL + 1 ? ID.sand : h > 23 ? ID.stone : ID.dirt;
        // Veins: a random spot spreads to its neighbours, because it is shared by 2x2x2 blocks.
        const vx = x >> 1, vy = y >> 1, vz = z >> 1;
        let roll = this.random(vx, vy, vz, 30);
        for (const [name, chance, below] of VEINS) {
            if (y < below && roll < chance) return this.random(x, y, z, 31) < 0.7 ? ID[name] : ID.stone;
            roll -= chance;
        }
        return y < -32 ? ID.stone_dark : ID.stone;
    }

    // --- Caves: long tunnels where two noises are both near zero, and some halls ---
    caveValue(x, y, z) {
        const a = this.noise3(x / 26, y / 16, z / 26, 100), b = this.noise3(x / 26, y / 16, z / 26, 200);
        const hall = this.noise3(x / 34, y / 15, z / 34, 300);
        const deep = Math.min(1, Math.max(0, (8 - y) / 40));
        const nearTop = Math.max(0, Math.min(0.16, (y + 9) * 0.009));       // few holes in the ground
        return Math.min(Math.hypot(a, b) - (0.135 + deep * 0.045), (0.66 - deep * 0.1) - hall) + nearTop;
    }

    // Near lakes the ground stays closed, so the water does not hang over a hole.
    caveRoof(x, z) {
        let lowest = Infinity;
        for (let dx = -2; dx <= 2; dx += 2) {
            for (let dz = -2; dz <= 2; dz += 2) lowest = Math.min(lowest, this.height(x + dx, z + dz));
        }
        return lowest <= SEA_LEVEL ? lowest - 4 : Infinity;
    }

    isCave(x, y, z) {
        if (y <= WORLD_BOTTOM || y > this.caveRoof(x, z)) return false;
        const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
        const v = (dx, dy, dz) => this.caveValue((cx + dx) * CELL, (cy + dy) * CELL, (cz + dz) * CELL);
        const tx = x / CELL - cx, ty = y / CELL - cy, tz = z / CELL - cz;
        return mix(mix(mix(v(0, 0, 0), v(1, 0, 0), tx), mix(v(0, 0, 1), v(1, 0, 1), tx), tz),
            mix(mix(v(0, 1, 0), v(1, 1, 0), tx), mix(v(0, 1, 1), v(1, 1, 1), tx), tz), ty) < 0;
    }

    fill(chunk) {
        const { x0, z0 } = chunk;
        // All heights in and 2 around the chunk, for quick access.
        const wide = CHUNK_SIZE + 4;
        const heights = new Int16Array(wide * wide);
        let highest = -Infinity;
        for (let i = 0; i < wide; i++) {
            for (let k = 0; k < wide; k++) {
                const h = heights[i * wide + k] = this.height(x0 - 2 + i, z0 - 2 + k);
                highest = Math.max(highest, h);
            }
        }

        // The same sum as isCave(), but with every corner worked out only once.
        const n = CHUNK_SIZE / CELL + 1;
        const yBase = Math.floor(WORLD_BOTTOM / CELL);
        const layers = Math.floor(highest / CELL) - yBase + 2;
        const corner = new Float64Array(n * n * layers);
        for (let j = 0, i = 0; j < layers; j++) {
            for (let b = 0; b < n; b++) {
                for (let a = 0; a < n; a++) corner[i++] = this.caveValue(x0 + a * CELL, (yBase + j) * CELL, z0 + b * CELL);
            }
        }

        for (let x = x0; x < x0 + CHUNK_SIZE; x++) {
            for (let z = z0; z < z0 + CHUNK_SIZE; z++) {
                const here = (x - x0 + 2) * wide + (z - z0 + 2);
                const h = heights[here];
                let lowest = h;                 // the same as caveRoof()
                for (let i = -2; i <= 2; i += 2) {
                    for (let k = -2; k <= 2; k += 2) lowest = Math.min(lowest, heights[here + i * wide + k]);
                }
                const roof = lowest <= SEA_LEVEL ? lowest - 4 : Infinity;
                const a = (x - x0) >> 2, b = (z - z0) >> 2;
                const tx = x / CELL - Math.floor(x / CELL), tz = z / CELL - Math.floor(z / CELL);
                const n2 = n * n;
                for (let y = WORLD_BOTTOM; y <= h; y++) {
                    if (y > WORLD_BOTTOM && y <= roof) {
                        const j = Math.floor(y / CELL) - yBase, ty = y / CELL - Math.floor(y / CELL);
                        const i = a + b * n + j * n2, up = n2;
                        const low = mix(mix(corner[i], corner[i + 1], tx), mix(corner[i + n], corner[i + n + 1], tx), tz);
                        const high = mix(mix(corner[i + up], corner[i + up + 1], tx), mix(corner[i + up + n], corner[i + up + n + 1], tx), tz);
                        if (mix(low, high, ty) < 0) {
                            if (y <= LAVA_LEVEL) chunk.fill(x, y, z, ID.lava);
                            continue;
                        }
                    }
                    chunk.fill(x, y, z, y === WORLD_BOTTOM ? ID.obsidian : this.groundBlock(x, y, z, h));
                }
                for (let y = Math.max(h + 1, WORLD_BOTTOM); y <= SEA_LEVEL; y++) chunk.fill(x, y, z, ID.water);
            }
        }
    }
}

export function chunkCoord(v) { return Math.floor(v / CHUNK_SIZE); }
