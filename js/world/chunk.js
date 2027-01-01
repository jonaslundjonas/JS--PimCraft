import { CHUNK_SIZE } from '../config.js';
import { AIR, BLOCKS, ID } from './blocks.js';

const S = CHUNK_SIZE;
const VOLUME = S * S * S;

// A column of the world, split into 16x16x16 sections. Only sections that
// contain something exist, so there is no height limit for building.
export class Chunk {
    constructor(cx, cz) {
        this.cx = cx;
        this.cz = cz;
        this.x0 = cx * S;
        this.z0 = cz * S;
        this.sections = new Map();      // section y -> Uint16Array of block ids
        this.glow = new Map();          // "x,y,z" -> [x, y, z, id] of every shining block
        this.meshes = new Map();        // section y -> THREE.Mesh[]
        this.dirty = new Set();         // section ys that need a new mesh
        this.meshed = false;            // the part near the surface
        this.deepMeshed = false;
        this.tintCache = null;
        this.queue = [];                // section ys that still need their first mesh
        this.tops = new Map();          // column -> height of the first free layer
    }

    // The first free layer above everything in a column, or null when it is empty.
    top(x, z) {
        const column = (x - this.x0) + (z - this.z0) * S;
        let top = this.tops.get(column);
        if (top === undefined) {
            top = null;
            for (const sy of [...this.sections.keys()].sort((a, b) => b - a)) {
                const section = this.sections.get(sy);
                let i = column + (S - 1) * S * S;
                while (i >= 0 && section[i] === AIR) i -= S * S;
                if (i >= 0) { top = sy * S + Math.floor(i / (S * S)) + 1; break; }
            }
            this.tops.set(column, top);
        }
        return top;
    }

    get(x, y, z) {
        const section = this.sections.get(Math.floor(y / S));
        if (!section) return AIR;
        return section[(x - this.x0) + (z - this.z0) * S + (y - Math.floor(y / S) * S) * S * S];
    }

    set(x, y, z, id) {
        const sy = Math.floor(y / S);
        let section = this.sections.get(sy);
        if (!section) {
            if (id === AIR) return;
            section = new Uint16Array(VOLUME);
            this.sections.set(sy, section);
        }
        const i = (x - this.x0) + (z - this.z0) * S + (y - sy * S) * S * S;
        if (section[i] === id) return;
        this.tops.delete((x - this.x0) + (z - this.z0) * S);
        if (this.glow.size) this.glow.delete(`${x},${y},${z}`);
        if (id !== AIR && BLOCKS[id].light) this.addGlow(x, y, z, id);
        section[i] = id;
    }

    // Quick version of set() for filling an empty chunk from below: no old block to clean up.
    fill(x, y, z, id) {
        const sy = y >> 4;
        let section = this.sections.get(sy);
        if (!section) this.sections.set(sy, section = new Uint16Array(VOLUME));
        section[(x & 15) + (z & 15) * S + (y & 15) * S * S] = id;
        if (BLOCKS[id].light) this.addGlow(x, y, z, id);
    }

    // For a lava lake a few lamps are enough.
    addGlow(x, y, z, id) {
        if (BLOCKS[id].liquid && (x & 3) + (z & 3) + (y & 1) !== 0) return;
        this.glow.set(`${x},${y},${z}`, [x, y, z, id]);
    }

    contains(x, z) {
        return x >= this.x0 && x < this.x0 + S && z >= this.z0 && z < this.z0 + S;
    }

    // Order matters: ground, then trees, then the player's own changes last.
    generate(terrain, edits, noTrees) {
        terrain.fill(this);
        this.finish(terrain, edits, noTrees);
    }

    finish(terrain, edits, noTrees) {
        this.tops.clear();
        // Look 3 blocks outside too: those trees have leaves reaching in here.
        for (let x = this.x0 - 3; x < this.x0 + S + 3; x++) {
            for (let z = this.z0 - 3; z < this.z0 + S + 3; z++) {
                const tree = terrain.tree(x, z);
                if (tree && !noTrees.has(`${x},${z}`)) this.addTree(tree, x, z);
            }
        }

        if (edits) {
            for (const [key, id] of edits) {
                const [x, y, z] = key.split(',').map(Number);
                this.set(x, y, z, id);
            }
        }
    }

    addTree({ base, parts }, x, z) {
        for (const [dx, dy, dz, id] of parts) {
            const bx = x + dx, by = base + dy, bz = z + dz;
            if (!this.contains(bx, bz)) continue;
            // Leaves only fill empty space; a trunk also goes through other leaves.
            if (!BLOCKS[id].leafy || this.get(bx, by, bz) === AIR) this.set(bx, by, bz, id);
        }
    }

    // Colors of the landscape for each column, worked out when first needed.
    tints(terrain) {
        if (this.tintCache) return this.tintCache;
        const list = this.tintCache = new Float32Array(S * S * 3);
        const c = [1, 1, 1];
        for (let z = 0; z < S; z++) {
            for (let x = 0; x < S; x++) {
                terrain.tint(this.x0 + x, this.z0 + z, c);
                list.set(c, (x + z * S) * 3);
            }
        }
        return list;
    }
}
