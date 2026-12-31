import { WORLD_BOTTOM } from '../config.js';
import { AIR, BLOCKS, ID, LIQUIDS } from './blocks.js';

const FLAT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const MAX_PER_STEP = 300;

// Makes water and lava run after something nearby has changed. Falls straight
// down; on a floor it spreads a few blocks. A flow without a source dries up.
export class Liquids {
    constructor(world) {
        this.world = world;
        this.waiting = {};
        this.timers = {};
        for (const kind in LIQUIDS) { this.waiting[kind] = new Map(); this.timers[kind] = 0; }
        world.onChange = (x, y, z) => this.wake(x, y, z);
    }

    clear() { for (const kind in LIQUIDS) this.waiting[kind].clear(); }

    // Looks again at a block and everything around it.
    wake(x, y, z) {
        for (const [dx, dy, dz] of [[0, 0, 0], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
            const block = BLOCKS[this.world.get(x + dx, y + dy, z + dz)];
            if (block && block.spring) this.waiting[block.spring].set(`${x + dx},${y + dy},${z + dz}`, [x + dx, y + dy, z + dz]);
            if (block && block.liquid) this.waiting[block.liquid].set(`${x + dx},${y + dy},${z + dz}`, [x + dx, y + dy, z + dz]);
        }
    }

    update(dt) {
        for (const kind in LIQUIDS) {
            this.timers[kind] -= dt;
            if (this.timers[kind] > 0 || !this.waiting[kind].size) continue;
            this.timers[kind] = LIQUIDS[kind].delay;
            const now = [...this.waiting[kind].entries()].slice(0, MAX_PER_STEP);
            for (const [key, cell] of now) { this.waiting[kind].delete(key); this.flow(kind, ...cell); }
        }
    }

    // A spring fills every free side and what is under it.
    pour(kind, x, y, z, levels) {
        for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
            const id = this.world.get(x + dx, y + dy, z + dz);
            const weaker = id !== AIR && BLOCKS[id].liquid === kind && BLOCKS[id].level && BLOCKS[id].level < levels;
            if ((id === AIR && y + dy >= WORLD_BOTTOM) || weaker) this.world.set(x + dx, y + dy, z + dz, ID[`${kind}_${levels}`]);
        }
    }

    flow(kind, x, y, z) {
        const { world } = this;
        if (!world.isLoaded(x, z)) return;
        const block = BLOCKS[world.get(x, y, z)];
        const levels = LIQUIDS[kind].levels;
        if (block && block.spring === kind) { this.pour(kind, x, y, z, levels); return; }
        if (!block || block.liquid !== kind) return;
        const strength = b => (b && b.spring === kind ? levels + 1 : b && b.liquid === kind ? (b.level || levels + 1) : 0);

        // Water meeting lava turns to stone.
        for (const [dx, dy, dz] of [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
            const other = BLOCKS[world.get(x + dx, y + dy, z + dz)];
            if (!other || !other.liquid || other.liquid === kind) continue;
            const lavaHere = kind === 'lava';
            const lava = lavaHere ? block : other;
            const at = lavaHere ? [x, y, z] : [x + dx, y + dy, z + dz];
            world.set(...at, lava.level ? ID.cobble : ID.obsidian);
            world.onSizzle(...at);
            if (lavaHere) return;
        }

        if (block.level) {
            const fed = strength(BLOCKS[world.get(x, y + 1, z)]) > 0
                || FLAT.some(([dx, dz]) => strength(BLOCKS[world.get(x + dx, y, z + dz)]) > block.level);
            if (!fed) { world.set(x, y, z, AIR); return; }
        }

        const under = BLOCKS[world.get(x, y - 1, z)];
        if (!under) {
            if (y - 1 >= WORLD_BOTTOM) world.set(x, y - 1, z, ID[`${kind}_${levels}`]);
            return;
        }
        if (under.liquid) {
            if (under.liquid === kind && under.level && under.level < levels) world.set(x, y - 1, z, ID[`${kind}_${levels}`]);
            return;
        }
        const next = strength(block) - 1;
        if (next < 1) return;
        for (const [dx, dz] of FLAT) {
            const id = world.get(x + dx, y, z + dz);
            const other = BLOCKS[id];
            if (id === AIR || (other.liquid === kind && other.level && other.level < next)) world.set(x + dx, y, z + dz, ID[`${kind}_${next}`]);
        }
    }
}
