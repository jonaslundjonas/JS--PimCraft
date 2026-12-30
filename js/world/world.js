import { CHUNK_SIZE, RENDER_DISTANCE, GLOW_LIGHTS } from '../config.js';
import { AIR, BLOCKS, ID } from './blocks.js';
import { Terrain, chunkCoord } from './terrain.js';
import { Chunk } from './chunk.js';
import { buildSection } from './mesher.js';

const DATA_DISTANCE = RENDER_DISTANCE + 1;   // one extra ring, so chunk borders mesh correctly
const chunkId = (cx, cz) => (cx + 1048576) * 2097152 + (cz + 1048576);

// Load order: nearest chunks first.
const RING = [];
for (let x = -DATA_DISTANCE; x <= DATA_DISTANCE; x++) {
    for (let z = -DATA_DISTANCE; z <= DATA_DISTANCE; z++) {
        RING.push({ x, z, d: x * x + z * z, visible: Math.max(Math.abs(x), Math.abs(z)) <= RENDER_DISTANCE });
    }
}
RING.sort((a, b) => a.d - b.d);

// Block (x, y, z) fills the space from (x, y, z) to (x+1, y+1, z+1).
// Graphics, collision, aiming and mobs all use that same rule.
export class World {
    constructor(scene, textures) {
        this.textures = textures;
        this.group = new THREE.Group();
        scene.add(this.group);
        this.chunks = new Map();
        this.edits = new Map();         // "cx,cz" -> Map("x,y,z" -> block id)
        this.noTrees = new Set();       // "x,z" of trees that old saves had removed
        this.last = null;
        this.pending = true;
        this.center = { cx: 0, cz: 0 };

        // A fixed set of lamps that jump to the nearest glowstones. Changing the
        // number of lights would make the browser rebuild its shaders.
        this.lamps = [];
        this.lampTimer = 0;
        for (let i = 0; i < GLOW_LIGHTS; i++) {
            const lamp = new THREE.PointLight(0xFFFF00, 0, 11);
            scene.add(lamp);
            this.lamps.push(lamp);
        }
        this.setSeed({ x: 0, z: 0 });
    }

    setSeed(seed) { this.terrain = new Terrain(seed); }

    unloadAll() {
        for (const chunk of this.chunks.values()) this.disposeMeshes(chunk);
        this.chunks.clear();
        this.last = null;
        this.pending = true;
    }

    // --- Blocks ---
    chunkAt(x, z) {
        const cx = chunkCoord(x), cz = chunkCoord(z);
        if (this.last && this.last.cx === cx && this.last.cz === cz) return this.last;
        const chunk = this.chunks.get(chunkId(cx, cz)) || null;
        if (chunk) this.last = chunk;
        return chunk;
    }

    isLoaded(x, z) { return this.chunkAt(x, z) !== null; }

    get(x, y, z) {
        const chunk = this.chunkAt(x, z);
        if (chunk) return chunk.get(x, y, z);
        return y <= this.terrain.height(x, z) ? ID.stone : AIR;
    }

    // The block a body is standing on, or null. Needs pos to be the feet.
    blockUnder(pos) {
        const id = this.get(Math.floor(pos.x), Math.floor(pos.y - 0.05), Math.floor(pos.z));
        return id === AIR ? null : BLOCKS[id];
    }

    isSolid(x, y, z) { return this.get(x, y, z) !== AIR; }

    // A change made by the player: stored in the save and shown at once.
    set(x, y, z, id) {
        const cx = chunkCoord(x), cz = chunkCoord(z);
        const key = `${cx},${cz}`;
        if (!this.edits.has(key)) this.edits.set(key, new Map());
        this.edits.get(key).set(`${x},${y},${z}`, id);

        const chunk = this.chunkAt(x, z);
        if (!chunk) return;
        chunk.set(x, y, z, id);
        this.lampTimer = 0;
        // Neighbours too, because blocks darken the corners around them.
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                for (let dz = -1; dz <= 1; dz++) this.markDirty(x + dx, y + dy, z + dz);
            }
        }
    }

    markDirty(x, y, z) {
        const chunk = this.chunkAt(x, z);
        if (chunk && chunk.meshed) chunk.dirty.add(Math.floor(y / CHUNK_SIZE));
    }

    // Height of the first free layer above everything in this column.
    topOf(x, z) {
        const chunk = this.chunkAt(x, z);
        if (!chunk) return this.terrain.height(x, z) + 1;
        const sections = [...chunk.sections.keys()].sort((a, b) => b - a);
        for (const sy of sections) {
            for (let y = sy * CHUNK_SIZE + CHUNK_SIZE - 1; y >= sy * CHUNK_SIZE; y--) {
                if (chunk.get(x, y, z) !== AIR) return y + 1;
            }
        }
        return this.terrain.height(x, z) + 1;
    }

    // An open place to stand near the world's centre, not on top of a tree.
    findSpawn() {
        let fallback = null;
        for (let r = 0; r <= 8; r++) {
            for (let x = -r; x <= r; x++) {
                for (let z = -r; z <= r; z++) {
                    if (Math.max(Math.abs(x), Math.abs(z)) !== r) continue;
                    const y = this.topOf(x, z);
                    const spot = { x: x + 0.5, y, z: z + 0.5 };
                    if (!fallback) fallback = spot;
                    const below = this.get(x, y - 1, z);
                    if (below !== AIR && below !== ID.leaves && below !== ID.wood) return spot;
                }
            }
        }
        return fallback;
    }

    // Walks the ray from block to block. Returns the block and the side that was hit.
    raycast(origin, dir, maxDistance) {
        const pos = [Math.floor(origin.x), Math.floor(origin.y), Math.floor(origin.z)];
        const o = [origin.x, origin.y, origin.z];
        const d = [dir.x, dir.y, dir.z];
        const step = d.map(Math.sign);
        const delta = d.map(v => v === 0 ? Infinity : Math.abs(1 / v));
        const next = d.map((v, i) => v === 0 ? Infinity
            : (v > 0 ? pos[i] + 1 - o[i] : o[i] - pos[i]) * delta[i]);
        for (;;) {
            const axis = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2);
            const distance = next[axis];
            if (distance > maxDistance) return null;
            pos[axis] += step[axis];
            next[axis] += delta[axis];
            const id = this.get(pos[0], pos[1], pos[2]);
            if (id !== AIR) {
                const normal = [0, 0, 0];
                normal[axis] = -step[axis];
                return { x: pos[0], y: pos[1], z: pos[2], id, normal, distance };
            }
        }
    }

    // --- Glowstone ---
    nearestGlow(pos, range) {
        let best = null, bestSq = range * range;
        for (const chunk of this.chunks.values()) {
            for (const [x, y, z, id] of chunk.glow.values()) {
                if (id !== ID.glowstone) continue;      // creatures only love glowstone
                const dx = x + 0.5 - pos.x, dy = y + 0.5 - pos.y, dz = z + 0.5 - pos.z;
                const sq = dx * dx + dy * dy + dz * dz;
                if (sq < bestSq) { bestSq = sq; best = { x: x + 0.5, y: y + 0.5, z: z + 0.5 }; }
            }
        }
        return best;
    }

    updateLamps(delta, pos) {
        this.lampTimer -= delta;
        if (this.lampTimer > 0) return;
        this.lampTimer = 0.25;
        const all = [];
        for (const chunk of this.chunks.values()) {
            for (const [x, y, z, id] of chunk.glow.values()) {
                all.push({ x, y, z, color: BLOCKS[id].light, d: (x - pos.x) ** 2 + (y - pos.y) ** 2 + (z - pos.z) ** 2 });
            }
        }
        all.sort((a, b) => a.d - b.d);
        this.lamps.forEach((lamp, i) => {
            const g = all[i];
            lamp.intensity = g ? 1.4 : 0;
            if (!g) return;
            lamp.color.setHex(g.color);
            lamp.position.set(g.x + 0.5, g.y + 0.5, g.z + 0.5);
        });
    }

    // --- Chunk loading ---
    // Loads what is missing around a position, stopping when budgetMs is used up.
    update(x, z, budgetMs = Infinity) {
        const cx = chunkCoord(x), cz = chunkCoord(z);
        if (cx !== this.center.cx || cz !== this.center.cz) {
            this.center = { cx, cz };
            this.pending = true;
            this.unloadFar(cx, cz);
        }
        this.rebuildDirty();
        if (!this.pending) return;

        const end = performance.now() + budgetMs;
        for (const r of RING) {
            this.loadData(cx + r.x, cz + r.z);
            if (r.visible) {
                const chunk = this.chunks.get(chunkId(cx + r.x, cz + r.z));
                if (!chunk.meshed) this.buildAll(chunk);
            }
            // The 3x3 chunks around the player are always loaded in full.
            if (r.d > 2 && performance.now() > end) return;
        }
        this.pending = false;
    }

    loadData(cx, cz) {
        const id = chunkId(cx, cz);
        if (this.chunks.has(id)) return;
        const chunk = new Chunk(cx, cz);
        chunk.generate(this.terrain, this.edits.get(`${cx},${cz}`), this.noTrees);
        this.chunks.set(id, chunk);
    }

    buildAll(chunk) {
        const { cx, cz } = chunk;
        for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) this.loadData(cx + dx, cz + dz);
        }
        chunk.meshed = true;
        for (const sy of chunk.sections.keys()) this.buildSection(chunk, sy);
    }

    buildSection(chunk, sy) {
        this.disposeSection(chunk, sy);
        const meshes = buildSection(this, chunk, sy, this.textures);
        for (const mesh of meshes) this.group.add(mesh);
        chunk.meshes.set(sy, meshes);
    }

    rebuildDirty() {
        for (const chunk of this.chunks.values()) {
            if (!chunk.dirty.size) continue;
            for (const sy of chunk.dirty) this.buildSection(chunk, sy);
            chunk.dirty.clear();
        }
    }

    unloadFar(cx, cz) {
        const limit = DATA_DISTANCE + 1;
        for (const [id, chunk] of this.chunks) {
            if (Math.abs(chunk.cx - cx) <= limit && Math.abs(chunk.cz - cz) <= limit) continue;
            this.disposeMeshes(chunk);
            this.chunks.delete(id);
        }
        this.last = null;
    }

    disposeSection(chunk, sy) {
        for (const mesh of chunk.meshes.get(sy) || []) {
            this.group.remove(mesh);
            mesh.geometry.dispose();
        }
        chunk.meshes.delete(sy);
    }

    disposeMeshes(chunk) {
        for (const sy of [...chunk.meshes.keys()]) this.disposeSection(chunk, sy);
        chunk.meshed = false;
    }
}
