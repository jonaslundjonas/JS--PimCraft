import { CHUNK_SIZE, SEA_LEVEL, WORLD_BOTTOM } from '../config.js';
import { ID } from './blocks.js';

// Pure functions of the seed: the same seed always gives the same world.
// Worlds from old saves keep generation 1. Never change how a generation
// looks, or saves no longer line up: add a new one instead.
export const NEWEST = 3;

export function createTerrain(seed, generation = NEWEST) {
    if (generation >= 3) return new BiomeTerrain(seed);
    return generation === 2 ? new Terrain(seed) : new OldTerrain(seed);
}

const PLAIN_FLORA = { grass: 0.1, tall: 0.035, flowers: 0.075, shrooms: 0.004, fern: 0, dead: 0 };

// Half a ball of leaves; reach is counted in steps, so the corners stay open.
function ball(parts, cx, cy, cz, size, reach, id) {
    for (let dx = -size; dx <= size; dx++) {
        for (let dz = -size; dz <= size; dz++) {
            for (let dy = 0; dy <= 2; dy++) {
                if (Math.abs(dx) + dy + Math.abs(dz) <= reach) parts.push([cx + dx, cy + dy, cz + dz, id]);
            }
        }
    }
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

    // The tree that stands here, as { base, parts: [dx, dy, dz, id] }, or null.
    // Trunks come first. No part is more than 3 blocks to the side.
    tree(x, z) {
        if (!this.isTree(x, z)) return null;
        const parts = [], log = this.treeLog(x, z), crown = this.treeHeight(x, z) - 1;
        for (let dy = 0; dy < crown; dy++) parts.push([0, dy, 0, log]);
        ball(parts, 0, crown, 0, 2, 3, ID.leaves);
        return { base: this.height(x, z) + 1, parts };
    }

    // How the landscape colors grass and leaves here, as [red, green, blue].
    tint(x, z, out) {
        const patch = Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * Math.sin(z * 0.06 + 1.3);
        out[0] = 1 + patch * 0.16;
        out[1] = 1 + patch * 0.04;
        out[2] = 1 - patch * 0.18;
    }

    // What grows on the ground: grass and tall grass per block, flowers in meadows.
    flora() { return PLAIN_FLORA; }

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

// --- Generation 3: different landscapes ---
const step = (from, to, v) => smooth(Math.max(0, Math.min(1, (v - from) / (to - from))));
const flora = (grass, tall, flowers, rest = {}) => ({ grass, tall, flowers, shrooms: 0.002, fern: 0, dead: 0, ...rest });

// trees: how many per block of forest. tint: color of grass and leaves.
export const BIOMES = {
    plains:   { label: 'Plains', trees: 0.002, flora: flora(0.16, 0.08, 0.05) },
    meadow:   { label: 'Flower meadow', trees: 0.003, flora: flora(0.12, 0.05, 0.3) },
    forest:   { label: 'Forest', trees: 0.026, flora: flora(0.1, 0.04, 0.05, { fern: 0.04, shrooms: 0.006 }) },
    taiga:    { label: 'Spruce forest', trees: 0.03, flora: flora(0.05, 0.02, 0.01, { fern: 0.12, shrooms: 0.004 }) },
    tundra:   { label: 'Snowy plains', trees: 0.003, flora: flora(0, 0, 0) },
    desert:   { label: 'Desert', trees: 0.006, flora: flora(0, 0, 0, { dead: 0.014 }) },
    savanna:  { label: 'Savanna', trees: 0.006, flora: flora(0.2, 0.16, 0.01) },
    jungle:   { label: 'Jungle', trees: 0.036, flora: flora(0.12, 0.1, 0.05, { fern: 0.2 }) },
    mesa:     { label: 'Red canyons', trees: 0.003, flora: flora(0, 0, 0, { dead: 0.012 }) },
    swamp:    { label: 'Swamp', trees: 0.013, flora: flora(0.16, 0.14, 0.01, { fern: 0.08, shrooms: 0.02 }) }
};

class BiomeTerrain extends Terrain {
    generation = 3;

    constructor(seed) {
        super(seed);
        this.climates = new Map();
    }

    // Temperature and rain, each around -1..1, slowly changing over the world.
    climate(x, z) {
        const key = (x + 4194304) * 8388608 + (z + 4194304);
        let c = this.climates.get(key);
        if (c) return c;
        if (this.climates.size > 60000) this.climates.clear();
        const wobble = this.noise2(x / 19, z / 19, 43) * 0.05;
        c = {
            heat: this.noise2(x / 150, z / 150, 40) * 1.25 + this.noise2(x / 50, z / 50, 44) * 0.2 + wobble,
            rain: this.noise2(x / 135, z / 135, 41) * 1.25 + this.noise2(x / 45, z / 45, 45) * 0.2 - wobble
        };
        this.climates.set(key, c);
        return c;
    }

    biome(x, z) {
        const { heat, rain } = this.climate(x, z);
        if (heat < -0.32) return rain > -0.05 ? 'taiga' : 'tundra';
        if (heat > 0.3) return rain < -0.3 ? 'mesa' : rain < 0.02 ? 'desert' : rain < 0.3 ? 'savanna' : 'jungle';
        if (rain > 0.45) return 'swamp';
        return rain > 0.08 ? 'forest' : rain > -0.22 ? 'meadow' : 'plains';
    }

    height(x, z) {
        const key = (x + 4194304) * 8388608 + (z + 4194304);
        const known = this.columns.get(key);
        if (known !== undefined) return known;
        let h = super.height(x, z);
        const { heat, rain } = this.climate(x, z);

        // Each landscape fades in from its border, so there are no strange cliffs.
        const mesa = step(0.3, 0.42, heat) * step(-0.3, -0.42, rain);
        if (mesa > 0 && h > SEA_LEVEL) {
            const raw = Math.max(0, this.noise2(x / 34, z / 34, 46) + 0.12) * 34;
            const terrace = Math.floor(raw / 6) * 6 + Math.min(6, (raw % 6) * 2.4);
            h += mesa * terrace;
        }
        const swamp = step(0.45, 0.58, rain) * step(0.3, 0.2, heat) * step(-0.32, -0.22, heat);
        if (swamp > 0) h = mix(h, 0.9 + this.noise2(x / 7, z / 7, 47) * 1.9, swamp);
        const desert = step(0.3, 0.4, heat) * step(0.02, -0.08, rain) * step(-0.3, -0.2, rain);
        if (desert > 0 && h > SEA_LEVEL) h += desert * Math.abs(Math.sin(x * 0.11 + this.noise2(x / 30, z / 30, 48) * 4)) * 3;
        const flat = step(-0.32, -0.45, heat) * step(-0.05, -0.15, rain);
        if (flat > 0 && h > SEA_LEVEL && h < 16) h = mix(h, 3 + h * 0.3, flat * 0.7);

        h = Math.floor(h);
        this.columns.set(key, h);
        return h;
    }

    // --- Ground ---
    topBlock(x, h, z) {
        const biome = this.biome(x, z);
        if (biome === 'mesa') return h <= SEA_LEVEL + 1 ? ID.red_sand : h > 14 ? band(h) : ID.red_sand;
        if (h <= SEA_LEVEL + 1 && biome !== 'swamp') return h < SEA_LEVEL - 5 ? ID.clay : ID.sand;
        if (h < SEA_LEVEL) return ID.clay;
        if (biome === 'desert') return ID.sand;
        if (biome === 'tundra' || (h > 19 && biome !== 'savanna')) return h > 23 ? ID.snow : ID.snow_grass;
        return ID.grass;
    }

    groundBlock(x, y, z, h) {
        if (y > h - 12 && y < h) {
            const biome = this.biome(x, z);
            if (biome === 'mesa' && y > SEA_LEVEL - 6) return y > h - 3 && h <= 14 ? ID.red_sand : band(y);
            if (biome === 'desert' && y > h - 9) return y > h - 4 ? ID.sand : ID.sandstone;
        }
        return super.groundBlock(x, y, z, h);
    }

    // --- Trees ---
    tree(x, z) {
        const h = this.height(x, z);
        const biome = this.biome(x, z);
        const shore = h <= SEA_LEVEL + 1;
        if (h < SEA_LEVEL + (biome === 'swamp' ? 0 : 1) || h > (biome === 'mesa' ? 14 : 21)) return null;
        const { heat } = this.climate(x, z);
        const palm = shore && heat > 0.22 && biome !== 'swamp';
        if (shore && !palm && biome !== 'swamp') return null;
        const clump = palm ? 0.02 : BIOMES[biome].trees * (0.5 + Math.max(0, this.noise2(x / 24, z / 24, 6) + 0.3) * 1.6);
        if (this.random(x, 0, z, 20) >= clump || this.isCave(x, h, z)) return null;

        const roll = this.random(x, 1, z, 21), parts = [];
        const trunk = (n, id) => { for (let dy = 0; dy < n; dy++) parts.push([0, dy, 0, id]); };
        if (palm) {
            const n = 5 + Math.floor(roll * 3);
            trunk(n, ID.wood);
            parts.push([0, n, 0, ID.leaves_jungle]);
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                parts.push([dx, n, dz, ID.leaves_jungle], [dx * 2, n, dz * 2, ID.leaves_jungle], [dx * 3, n - 1, dz * 3, ID.leaves_jungle]);
            }
        } else if (biome === 'desert' || biome === 'mesa') {
            trunk(1 + Math.floor(roll * 3.5), ID.cactus);
        } else if (biome === 'taiga' || biome === 'tundra') {
            const n = 6 + Math.floor(roll * 5);
            trunk(n, ID.spruce);
            for (let dy = 2; dy <= n + 1; dy++) {
                const left = n + 1 - dy;
                const size = left === 0 ? 0 : left < 3 ? 1 : (left % 2 ? 2 : 1) + (left > 6 && left % 2 ? 1 : 0);
                layer(parts, dy, size, ID.leaves_spruce, size > 1 ? size * 1.45 : 1.1);
            }
        } else if (biome === 'jungle') {
            const n = 8 + Math.floor(roll * 6);
            trunk(n, ID.wood);
            layer(parts, n - 2, 2, ID.leaves_jungle, 2.6);
            layer(parts, n - 1, 3, ID.leaves_jungle, 3.7);
            layer(parts, n, 3, ID.leaves_jungle, 3.2);
            layer(parts, n + 1, 1, ID.leaves_jungle, 1.5);
        } else if (biome === 'savanna') {
            const n = 5 + Math.floor(roll * 3);
            trunk(n, ID.acacia);
            layer(parts, n, 3, ID.leaves_acacia, 3.4);
            layer(parts, n + 1, 1, ID.leaves_acacia, 1.5);
        } else if (biome === 'swamp') {
            const n = 5 + Math.floor(roll * 2);
            trunk(n, ID.wood);
            layer(parts, n - 1, 3, ID.leaves, 3.2);
            layer(parts, n, 2, ID.leaves, 2.6);
            // Leaves hanging down from the edge.
            for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2]]) {
                const long = Math.floor(this.random(x + dx, 2, z + dz, 22) * 4);
                for (let k = 1; k <= long; k++) parts.push([dx, n - 1 - k, dz, ID.leaves]);
            }
        } else {
            const birch = this.noise2(x / 60, z / 60, 7) > 0.12;
            const n = 3 + Math.floor(roll * 4) + (birch ? 1 : 0);
            trunk(n, birch ? ID.birch : ID.wood);
            ball(parts, 0, n - 1, 0, 2, 3, birch ? ID.leaves_birch : ID.leaves);
            parts.push([0, n - 1, 0, birch ? ID.birch : ID.wood]);
        }
        return { base: h + 1, parts };
    }

    tint(x, z, out) {
        const { heat, rain } = this.climate(x, z);
        const hot = step(0.05, 0.5, heat), cold = step(-0.05, -0.5, heat), wet = step(0, 0.6, rain), dry = step(0, -0.5, rain);
        const patch = this.noise2(x / 21, z / 21, 49) * 0.07;
        out[0] = 1 + hot * (0.42 - wet * 0.55) + dry * 0.16 - cold * 0.16 - wet * 0.1 + patch;
        out[1] = 1 + hot * 0.04 - cold * 0.06 - wet * 0.03 + patch * 0.5;
        out[2] = 1 - hot * 0.3 + cold * 0.08 - dry * 0.12 - patch;
    }

    flora(x, z) { return BIOMES[this.biome(x, z)].flora; }
}

// A flat round layer of leaves.
function layer(parts, dy, size, id, radius) {
    for (let dx = -size; dx <= size; dx++) {
        for (let dz = -size; dz <= size; dz++) if (Math.hypot(dx, dz) <= radius) parts.push([dx, dy, dz, id]);
    }
}

// The colored stripes in canyon walls.
function band(y) {
    return [ID.terracotta, ID.terracotta, ID.terracotta_light, ID.terracotta, ID.terracotta_dark, ID.terracotta, ID.terracotta_light, ID.terracotta][((y % 8) + 8) % 8];
}

export function chunkCoord(v) { return Math.floor(v / CHUNK_SIZE); }
