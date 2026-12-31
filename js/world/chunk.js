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
        this.sections = new Map();      // section y -> Uint8Array of block ids
        this.glow = new Map();          // "x,y,z" -> [x, y, z, id] of every shining block
        this.meshes = new Map();        // section y -> THREE.Mesh[]
        this.dirty = new Set();         // section ys that need a new mesh
        this.meshed = false;            // the part near the surface
        this.deepMeshed = false;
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
            section = new Uint8Array(VOLUME);
            this.sections.set(sy, section);
        }
        const i = (x - this.x0) + (z - this.z0) * S + (y - sy * S) * S * S;
        if (section[i] === id) return;
        if (this.glow.size) this.glow.delete(`${x},${y},${z}`);
        if (id !== AIR && BLOCKS[id].light) this.addGlow(x, y, z, id);
        section[i] = id;
    }

    // Quick version of set() for filling an empty chunk from below: no old block to clean up.
    fill(x, y, z, id) {
        const sy = y >> 4;
        let section = this.sections.get(sy);
        if (!section) this.sections.set(sy, section = new Uint8Array(VOLUME));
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

        // Look 2 blocks outside too: those trees have leaves reaching in here.
        for (let x = this.x0 - 2; x < this.x0 + S + 2; x++) {
            for (let z = this.z0 - 2; z < this.z0 + S + 2; z++) {
                if (terrain.isTree(x, z) && !noTrees.has(`${x},${z}`)) this.addTree(terrain, x, z);
            }
        }

        if (edits) {
            for (const [key, id] of edits) {
                const [x, y, z] = key.split(',').map(Number);
                this.set(x, y, z, id);
            }
        }
    }

    addTree(terrain, x, z) {
        const base = terrain.height(x, z) + 1;
        const crown = base + terrain.treeHeight(x, z) - 1;
        const log = terrain.treeLog(x, z);
        if (this.contains(x, z)) {
            for (let y = base; y < crown; y++) this.set(x, y, z, log);
        }
        for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
                if (!this.contains(x + dx, z + dz)) continue;
                for (let dy = 0; dy <= 2; dy++) {
                    if (Math.abs(dx) + dy + Math.abs(dz) > 3) continue;
                    if (this.get(x + dx, crown + dy, z + dz) === AIR) {
                        this.set(x + dx, crown + dy, z + dz, ID.leaves);
                    }
                }
            }
        }
    }
}
