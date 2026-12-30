import { CHUNK_SIZE } from '../config.js';
import { ID } from './blocks.js';

// Pure functions of the seed: the same seed always gives the same world.
// Do not change height() or isTree(), or old saves will no longer line up.
export class Terrain {
    constructor(seed) {
        this.seed = { x: seed.x, z: seed.z };
    }

    height(x, z) {
        const sx = x + this.seed.x;
        const sz = z + this.seed.z;
        const h1 = Math.sin(sx / 25) * Math.cos(sz / 25) * 6;
        const h2 = Math.sin(sx / 8) * Math.cos(sz / 8) * 2;
        const h3 = Math.sin(sx / 2) * Math.sin(sz / 3) * 0.5;
        return Math.floor(h1 + h2 + h3);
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

    // Block at a position at or below the surface.
    groundBlock(x, y, z, surface) {
        if (y === surface) return ID.grass;
        if (y > surface - 4) return ID.dirt;
        if (y < -30 && this.random(x, y, z, 1) < 0.05) return ID.stone_black;
        if (y < -10 && this.random(x, y, z, 2) < 0.05) return ID.stone_dark;
        return ID.stone;
    }

    // Repeatable random number 0..1 for a position.
    random(x, y, z, salt) {
        let h = Math.imul(x + this.seed.x, 374761393) ^ Math.imul(y, 668265263)
              ^ Math.imul(z + this.seed.z, 1274126177) ^ Math.imul(salt, 1442695041);
        h = Math.imul(h ^ (h >>> 13), 1103515245);
        h = Math.imul(h ^ (h >>> 16), 2246822519);
        return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
    }
}

export function chunkCoord(v) { return Math.floor(v / CHUNK_SIZE); }
