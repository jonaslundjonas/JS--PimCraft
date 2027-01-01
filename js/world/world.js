import { CHUNK_SIZE, DEEP_DISTANCE, DEEP_Y, FARTHEST, FIRST_WORLD, LAMP_RANGE, LAMP_STEPS, VIEW } from '../config.js';
import { AIR, BLOCKS, ID, aimOf, liquidHeight } from './blocks.js';
import { createTerrain, chunkCoord } from './terrain.js';
import { Chunk } from './chunk.js';
import { buildSection } from './mesher.js';
import { flowOf } from './liquids.js';

const DATA_DISTANCE = FARTHEST + 1;     // one extra ring, so chunk borders mesh correctly
const isDeep = sy => (sy + 1) * CHUNK_SIZE <= DEEP_Y;
const chunkId = (cx, cz) => (cx + 1048576) * 2097152 + (cz + 1048576);

// Load order: nearest chunks first.
const RING = [];
for (let x = -DATA_DISTANCE; x <= DATA_DISTANCE; x++) {
    for (let z = -DATA_DISTANCE; z <= DATA_DISTANCE; z++) {
        const away = Math.max(Math.abs(x), Math.abs(z));
        RING.push({ x, z, away, d: x * x + z * z, deep: away <= DEEP_DISTANCE });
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
        this.getter = (x, y, z) => this.get(x, y, z);
        this.season = 'summer';
        this.onBeforeSet = () => {};    // (x, y, z, old id)
        this.onChange = () => {};       // (x, y, z)
        this.spinners = [];             // turntables that turn, see turntable.js
        // The world without the blocks that turn on them.
        this.still = Object.create(this);
        this.still.spinners = [];
        this.still.get = (x, y, z) => this.spinners.some(t => t.cells.size && t.hasColumn(x, z) && t.cells.has(`${x},${y},${z}`)) ? AIR : this.get(x, y, z);
        this.still.getter = this.still.get;
        this.onSizzle = () => {};       // (x, y, z), when water meets lava
        this.last = null;
        this.pending = true;
        this.center = { cx: 0, cz: 0 };

        // A fixed set of lamps that jump to the nearest glowstones. Changing the
        // number of lights would make the browser rebuild its shaders.
        this.lamps = [];
        this.lampTimer = 0;
        this.lampStep = 0;
        for (let i = 0; i < LAMP_STEPS[LAMP_STEPS.length - 1]; i++) {
            const lamp = new THREE.PointLight(0xFFFF00, 0, 11);
            lamp.visible = false;
            scene.add(lamp);
            this.lamps.push(lamp);
        }
        this.setSeed(FIRST_WORLD);
    }

    setSeed(seed, generation) { this.terrain = createTerrain(seed, generation); }

    // Only the pictures change, so every mesh is built again from the same blocks.
    setSeason(season) {
        this.season = season;
        for (const chunk of this.chunks.values()) this.disposeMeshes(chunk);
        this.restartWork();
    }

    unloadAll() {
        for (const chunk of this.chunks.values()) this.disposeMeshes(chunk);
        this.chunks.clear();
        this.last = null;
        this.restartWork();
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
        const t = this.spinnerAt(pos);
        if (t) pos = t.turn(new THREE.Vector3().copy(pos), -1);
        const id = this.get(Math.floor(pos.x), Math.floor(pos.y - 0.05), Math.floor(pos.z));
        return id === AIR ? null : BLOCKS[id];
    }

    isSolid(x, y, z) {
        const id = this.get(x, y, z);
        return id !== AIR && BLOCKS[id].solid;
    }

    // The liquid at a point ('water', 'lava' or null).
    liquidAt(x, y, z) {
        const id = this.get(Math.floor(x), Math.floor(y), Math.floor(z));
        if (id === AIR || !BLOCKS[id].liquid) return null;
        const above = BLOCKS[this.get(Math.floor(x), Math.floor(y) + 1, Math.floor(z))];
        const full = above && above.liquid === BLOCKS[id].liquid;
        return full || y - Math.floor(y) < liquidHeight(BLOCKS[id]) ? BLOCKS[id].liquid : null;
    }

    // Which way the liquid at a point pushes, as [x, z].
    currentAt(x, y, z) { return flowOf(this.getter, Math.floor(x), Math.floor(y), Math.floor(z)); }

    // True when the topmost thing here is ground you can stand on.
    isDry(x, z) {
        const id = this.get(x, this.topOf(x, z) - 1, z);
        return id !== AIR && BLOCKS[id].solid;
    }

    // A change made by the player: stored in the save and shown at once.
    set(x, y, z, id) {
        this.onBeforeSet(x, y, z, this.get(x, y, z));
        const cx = chunkCoord(x), cz = chunkCoord(z);
        const key = `${cx},${cz}`;
        if (!this.edits.has(key)) this.edits.set(key, new Map());
        this.edits.get(key).set(`${x},${y},${z}`, id);

        const chunk = this.chunkAt(x, z);
        if (!chunk) return;
        chunk.set(x, y, z, id);
        this.onChange(x, y, z);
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
        const sy = Math.floor(y / CHUNK_SIZE);
        if (chunk && (isDeep(sy) ? chunk.deepMeshed : chunk.meshed)) chunk.dirty.add(sy);
    }

    // Height of the first free layer above everything in this column.
    topOf(x, z) {
        const chunk = this.chunkAt(x, z);
        if (!chunk) return this.terrain.height(x, z) + 1;
        return chunk.top(x, z) ?? this.terrain.height(x, z) + 1;
    }

    // An open place to stand near the world's centre, not on top of a tree.
    findSpawn() {
        let fallback = null;
        for (let r = 0; r <= 60; r++) {
            for (let x = -r; x <= r; x++) {
                for (let z = -r; z <= r; z++) {
                    if (Math.max(Math.abs(x), Math.abs(z)) !== r) continue;
                    if (!this.isLoaded(x, z)) continue;
                    const y = this.topOf(x, z);
                    const spot = { x: x + 0.5, y, z: z + 0.5 };
                    if (!fallback) fallback = spot;
                    const below = this.get(x, y - 1, z);
                    if (below !== AIR && BLOCKS[below].solid && !BLOCKS[below].leafy && !BLOCKS[below].log) return spot;
                }
            }
        }
        return fallback;
    }

    // The block a ray hits first. On a turntable that turns, the ray is turned
    // back first; then hit.spinner is that table, and the point is in the world.
    raycast(origin, dir, maxDistance, liquids = false) {
        if (!this.spinners.length) return this.cast(origin, dir, maxDistance, liquids);
        let best = this.still.cast(origin, dir, maxDistance, liquids);
        for (const t of this.spinners) {
            if (!t.view) continue;
            const hit = t.view.cast(t.turn(new THREE.Vector3().copy(origin), -1), t.turnWay(new THREE.Vector3().copy(dir), -1), maxDistance, liquids);
            if (!hit || (best && hit.distance > best.distance + 1e-3)) continue;
            best = { ...hit, point: t.turn(hit.point, 1), spinner: t };
        }
        return best;
    }

    // The table that turns under these feet, or null.
    spinnerAt(pos) { return this.spinners.length ? this.spinners.find(t => t.view && t.under(pos)) || null : null; }

    // Walks the ray from block to block. Returns the block and the side that was hit.
    // Liquids are looked through, unless liquids is true.
    cast(origin, dir, maxDistance, liquids) {
        const pos = [Math.floor(origin.x), Math.floor(origin.y), Math.floor(origin.z)];
        const o = [origin.x, origin.y, origin.z];
        const d = [dir.x, dir.y, dir.z];
        const step = d.map(Math.sign);
        const delta = d.map(v => v === 0 ? Infinity : Math.abs(1 / v));
        const next = d.map((v, i) => v === 0 ? Infinity
            : (v > 0 ? pos[i] + 1 - o[i] : o[i] - pos[i]) * delta[i]);
        let axis = -1, distance = 0;
        while (distance <= maxDistance) {
            const id = this.get(pos[0], pos[1], pos[2]);
            const block = BLOCKS[id];
            let hit = null;
            if (block && block.boxes) hit = rayBoxes(aimOf(block, this.getter, pos[0], pos[1], pos[2]), o, d, pos, maxDistance);
            else if (block && axis >= 0 && (liquids || !block.liquid)) {
                const normal = [0, 0, 0];
                normal[axis] = -step[axis];
                hit = { distance, normal };
            }
            if (hit) {
                const point = new THREE.Vector3(...o).addScaledVector(dir, hit.distance);
                return { x: pos[0], y: pos[1], z: pos[2], id, normal: hit.normal, distance: hit.distance, point };
            }
            axis = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2);
            distance = next[axis];
            pos[axis] += step[axis];
            next[axis] += delta[axis];
        }
        return null;
    }

    // --- Glowstone ---
    nearestGlow(pos, range) {
        let best = null, bestSq = range * range;
        for (const chunk of this.chunks.values()) {
            for (const [x, y, z, id] of chunk.glow.values()) {
                if (id !== ID.glowstone && BLOCKS[id].kind !== 'torch') continue;
                const dx = x + 0.5 - pos.x, dy = y + 0.5 - pos.y, dz = z + 0.5 - pos.z;
                const sq = dx * dx + dy * dy + dz * dz;
                if (sq < bestSq) { bestSq = sq; best = { x: x + 0.5, y: y + 0.5, z: z + 0.5 }; }
            }
        }
        return best;
    }

    // power: lamps are weaker in daylight, where you hardly need them.
    updateLamps(delta, pos, power = 1) {
        this.lampTimer -= delta;
        if (this.lampTimer > 0) return;
        this.lampTimer = 0.25;
        // Only what shines close by; all the others would not reach you anyway.
        const near = [], limit = LAMP_RANGE * LAMP_RANGE;
        const cx = chunkCoord(Math.floor(pos.x)), cz = chunkCoord(Math.floor(pos.z));
        for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
                const chunk = this.chunks.get(chunkId(cx + dx, cz + dz));
                if (!chunk) continue;
                for (const glow of chunk.glow.values()) {
                    const d = (glow[0] - pos.x) ** 2 + (glow[1] - pos.y) ** 2 + (glow[2] - pos.z) ** 2;
                    if (d < limit) near.push({ glow, d });
                }
            }
        }
        near.sort((a, b) => a.d - b.d);
        // Up at once, down only after a while, so it does not go back and forth.
        let step = LAMP_STEPS.findIndex(n => n >= near.length);
        if (step < 0) step = LAMP_STEPS.length - 1;
        this.lampCalm = step < this.lampStep ? (this.lampCalm || 0) + 0.25 : 0;
        if (step > this.lampStep || this.lampCalm > 4) { this.lampStep = step; this.lampCalm = 0; }
        const count = LAMP_STEPS[this.lampStep];
        this.lamps.forEach((lamp, i) => {
            const g = i < count && near[i];
            lamp.visible = i < count;
            lamp.intensity = 0;
            if (!g) return;
            const { light, shine } = BLOCKS[g.glow[3]];
            // Many lamps in one room share the work, or it would be far too bright.
            const room = shine < 1 ? near.slice(0, count).filter(o => BLOCKS[o.glow[3]].shine < 1
                && Math.hypot(o.glow[0] - g.glow[0], o.glow[1] - g.glow[1], o.glow[2] - g.glow[2]) < 9).length : 1;
            lamp.intensity = 1.4 * power * shine / Math.pow(room, 0.55);
            lamp.color.setHex(light);
            lamp.position.set(g.glow[0] + 0.5, g.glow[1] + 0.5, g.glow[2] + 0.5);
            for (const t of this.spinners) if (t.holds(...g.glow)) t.turn(lamp.position, 1);
        });
    }

    // Lets the browser prepare for every number of lamps while the game loads,
    // or the first torch would make it stop for a moment.
    warmUp(prepare) {
        for (const count of [...LAMP_STEPS].reverse()) {
            this.lamps.forEach((lamp, i) => { lamp.visible = i < count; });
            prepare();
        }
        this.lampStep = 0;
    }

    // --- Chunk loading ---
    // Loads what is missing around a position, stopping when budgetMs is used up.
    update(x, z, budgetMs = Infinity) {
        const cx = chunkCoord(x), cz = chunkCoord(z);
        if (cx !== this.center.cx || cz !== this.center.cz) {
            this.center = { cx, cz };
            this.restartWork();
            this.unloadFar(cx, cz);
            this.hideFarCaves(cx, cz);
        }
        this.rebuildDirty(budgetMs === Infinity ? Infinity : budgetMs * 2);
        if (!this.pending) return;

        // Small steps, and never more in one frame than there is time for.
        const end = performance.now() + budgetMs;
        this.work ||= this.steps(cx, cz);
        for (;;) {
            const { value: needed, done } = this.work.next();
            if (done) { this.pending = false; this.work = null; return; }
            if (!needed && performance.now() > end) return;
        }
    }

    // Nearest first. Gives true while it works on the chunks right around you.
    *steps(cx, cz) {
        for (const r of RING) {
            if (r.away > VIEW.distance + 1) continue;
            const needed = r.d <= 2;
            const load = function* (x, z) {
                if (this.chunks.has(chunkId(x, z))) return;
                const chunk = new Chunk(x, z);
                this.terrain.fill(chunk);
                yield needed;
                chunk.finish(this.terrain, this.edits.get(`${x},${z}`), this.noTrees);
                this.chunks.set(chunkId(x, z), chunk);
                yield needed;
            }.bind(this);
            yield* load(cx + r.x, cz + r.z);
            if (r.away > VIEW.distance) continue;
            const chunk = this.chunks.get(chunkId(cx + r.x, cz + r.z));
            const deep = r.deep && !chunk.deepMeshed;
            if (!chunk.meshed || deep) {
                for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) yield* load(chunk.cx + dx, chunk.cz + dz);
                for (const sy of chunk.sections.keys()) if (isDeep(sy) ? deep : !chunk.meshed) chunk.queue.push(sy);
                chunk.meshed = true;
                if (deep) chunk.deepMeshed = true;
            }
            while (chunk.queue.length) {
                this.buildSection(chunk, chunk.queue.pop());
                yield needed;
            }
        }
    }

    // How far you can see. Slow computers see less, fast ones more.
    setView(distance) {
        if (distance === VIEW.distance) return;
        VIEW.distance = distance;
        for (const chunk of this.chunks.values()) {
            const away = Math.max(Math.abs(chunk.cx - this.center.cx), Math.abs(chunk.cz - this.center.cz));
            if (away > distance) this.disposeMeshes(chunk);
        }
        this.restartWork();
    }

    restartWork() { this.pending = true; this.work = null; }

    // above: you are in the open, where only the caves right under you could show.
    setAbove(above) {
        if (above === this.above) return;
        this.above = above;
        this.hideFarCaves(this.center.cx, this.center.cz);
    }

    // Caves you walked away from stay in memory, but are not drawn.
    hideFarCaves(cx, cz) {
        for (const chunk of this.chunks.values()) {
            if (!chunk.deepMeshed) continue;
            const near = Math.max(Math.abs(chunk.cx - cx), Math.abs(chunk.cz - cz)) <= (this.above ? 1 : DEEP_DISTANCE);
            for (const [sy, meshes] of chunk.meshes) if (isDeep(sy)) meshes.forEach(m => { m.visible = near; });
        }
    }

    buildSection(chunk, sy) {
        this.disposeSection(chunk, sy);
        const meshes = buildSection(this, chunk, sy, this.textures, isDeep(sy));
        const far = this.above && isDeep(sy) && Math.max(Math.abs(chunk.cx - this.center.cx), Math.abs(chunk.cz - this.center.cz)) > 1;
        for (const mesh of meshes) { mesh.visible = !far; this.group.add(mesh); }
        chunk.meshes.set(sy, meshes);
    }

    // What you changed is shown at once; a flood can take a few frames.
    rebuildDirty(budgetMs = Infinity) {
        let end = 0;
        for (const chunk of this.chunks.values()) {
            if (!chunk.dirty.size) continue;
            end ||= performance.now() + budgetMs;
            for (const sy of chunk.dirty) {
                chunk.dirty.delete(sy);
                this.buildSection(chunk, sy);
                if (performance.now() > end) return;
            }
        }
    }

    unloadFar(cx, cz) {
        const limit = VIEW.distance + 2;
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
        chunk.meshed = chunk.deepMeshed = false;
        chunk.queue = [];
        chunk.dirty.clear();
    }
}

// Nearest hit on the boxes that make up a door, stair or torch.
function rayBoxes(boxes, o, d, cell, maxDistance) {
    let best = null;
    for (const b of boxes) {
        let near = -Infinity, far = Infinity, side = 0;
        for (let i = 0; i < 3; i++) {
            const low = cell[i] + b[i], high = cell[i] + b[i + 3];
            if (d[i] === 0) {
                if (o[i] < low || o[i] > high) far = -Infinity;
                continue;
            }
            const a = (low - o[i]) / d[i], c = (high - o[i]) / d[i];
            if (Math.min(a, c) > near) { near = Math.min(a, c); side = i; }
            far = Math.min(far, Math.max(a, c));
        }
        if (near > far || near < 0 || near > maxDistance || (best && near >= best.distance)) continue;
        const normal = [0, 0, 0];
        normal[side] = -Math.sign(d[side]);
        best = { distance: near, normal };
    }
    return best;
}
