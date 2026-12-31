import { WORLD_BOTTOM } from '../config.js';
import { AIR, BLOCKS, ID, LIQUIDS } from './blocks.js';

const FLAT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AROUND = [[0, 0, 0], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const MAX_PER_STEP = 500;

const isSource = (b, kind) => !!b && ((b.liquid === kind && b.level === 0) || b.spring === kind);
// Torches and the like are washed away.
const washable = b => !b || (b.support && !b.climb);

// How strong the liquid is in a block: one more than the highest flow for a
// source or for liquid that comes falling down, 0 when there is none.
function strength(get, kind, x, y, z) {
    const b = BLOCKS[get(x, y, z)];
    const top = LIQUIDS[kind].levels + 1;
    if (isSource(b, kind)) return top;
    if (!b || b.liquid !== kind) return 0;
    return BLOCKS[get(x, y + 1, z)]?.liquid === kind ? top : b.level;
}

// The direction a liquid moves in, as [x, z]; [0, 0] when it stands still.
export function flowOf(get, x, y, z) {
    const b = BLOCKS[get(x, y, z)];
    if (!b || !b.liquid) return [0, 0];
    const here = strength(get, b.liquid, x, y, z);
    let fx = 0, fz = 0;
    for (const [dx, dz] of FLAT) {
        const n = BLOCKS[get(x + dx, y, z + dz)];
        let slope = 0;
        if (n && n.liquid === b.liquid) slope = here - strength(get, b.liquid, x + dx, y, z + dz);
        else if (!n || !n.solid) {
            // Over an edge: the drop counts.
            const lower = BLOCKS[get(x + dx, y - 1, z + dz)];
            if (!lower || lower.liquid === b.liquid) slope = here;
        }
        fx += dx * slope;
        fz += dz * slope;
    }
    const length = Math.hypot(fx, fz);
    return length < 0.01 ? [0, 0] : [fx / length, fz / length];
}

// Water and lava, step by step:
// - it falls as long as it can; where it lands it spreads, weaker each block
// - it looks for the nearest edge and runs only that way
// - a block of water between two sources becomes a source, so pools fill up
// - without a source it dries up again
export class Liquids {
    constructor(world) {
        this.world = world;
        this.get = world.getter;
        this.waiting = {};
        this.timers = {};
        for (const kind in LIQUIDS) { this.waiting[kind] = new Map(); this.timers[kind] = 0; }
        world.onChange = (x, y, z) => this.wake(x, y, z);
    }

    clear() { for (const kind in LIQUIDS) this.waiting[kind].clear(); }

    // Looks again at a block and everything around it.
    wake(x, y, z) {
        for (const [dx, dy, dz] of AROUND) {
            const block = BLOCKS[this.get(x + dx, y + dy, z + dz)];
            const kind = block && (block.liquid || block.spring);
            if (kind) this.waiting[kind].set(`${x + dx},${y + dy},${z + dz}`, [x + dx, y + dy, z + dz]);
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

    flow(kind, x, y, z) {
        const { world, get } = this;
        if (!world.isLoaded(x, z)) return;
        let block = BLOCKS[get(x, y, z)];
        if (!block || (block.liquid !== kind && block.spring !== kind)) return;
        const { levels, endless } = LIQUIDS[kind];
        if (block.liquid && this.meet(kind, block, x, y, z)) return;

        // A flow is as strong as what feeds it.
        if (block.liquid && block.level) {
            const wanted = this.fed(kind, x, y, z, levels, endless);
            if (wanted !== block.name) {
                world.set(x, y, z, wanted ? ID[wanted] : AIR);
                if (!wanted) return;
                block = BLOCKS[get(x, y, z)];
            }
        }

        const under = BLOCKS[get(x, y - 1, z)];
        const canFall = y - 1 >= WORLD_BOTTOM && (washable(under) || (under.liquid === kind && under.level > 0));
        if (canFall) this.pour(kind, x, y - 1, z, levels);
        const source = isSource(block, kind);
        const held = under && !under.liquid && !washable(under);       // it stands on something
        if (!source && (canFall || !held)) return;
        if (canFall && !block.spring) return;

        const next = strength(get, kind, x, y, z) - 1;
        if (next < 1) return;
        for (const [dx, dz] of block.spring ? FLAT : this.bestWays(kind, x, y, z)) this.pour(kind, x + dx, y, z + dz, next);
    }

    // The name of the liquid that belongs here, or null when nothing feeds it.
    fed(kind, x, y, z, levels, endless) {
        const { get } = this;
        const above = BLOCKS[get(x, y + 1, z)];
        if (above && (above.liquid === kind || above.spring === kind)) return `${kind}_${levels}`;
        let best = 0, sources = 0;
        for (const [dx, dz] of FLAT) {
            best = Math.max(best, strength(get, kind, x + dx, y, z + dz));
            if (BLOCKS[get(x + dx, y, z + dz)]?.liquid === kind && BLOCKS[get(x + dx, y, z + dz)].level === 0) sources++;
        }
        const under = BLOCKS[get(x, y - 1, z)];
        if (endless && sources >= 2 && under && (under.solid || isSource(under, kind))) return kind;
        return best > 1 ? `${kind}_${best - 1}` : null;
    }

    // Puts a flow in a block, if there is room for it or it is stronger.
    pour(kind, x, y, z, level) {
        const id = this.get(x, y, z), there = BLOCKS[id];
        const weaker = there && there.liquid === kind && there.level > 0 && there.level < level;
        if (washable(there) || weaker) this.world.set(x, y, z, ID[`${kind}_${level}`]);
        else if (there.liquid && there.liquid !== kind) this.waiting[kind].set(`${x},${y},${z}`, [x, y, z]);
    }

    // Of the four sides, those with the shortest way to an edge. All sides when
    // there is no edge close by.
    bestWays(kind, x, y, z) {
        const { get } = this;
        const open = (cx, cz) => {
            const b = BLOCKS[get(cx, y, cz)];
            return washable(b) || (b.liquid === kind && b.level > 0);
        };
        const edge = (cx, cz) => {
            const b = BLOCKS[get(cx, y - 1, cz)];
            return washable(b) || b.liquid === kind;
        };
        const reach = LIQUIDS[kind].look;
        let best = reach + 1, ways = [];
        for (const [dx, dz] of FLAT) {
            if (!open(x + dx, z + dz)) continue;
            // Walk outwards from this side until an edge is found.
            let steps = reach + 1, front = [[x + dx, z + dz]];
            const seen = new Set([`${x},${z}`, `${x + dx},${z + dz}`]);
            for (let n = 0; n <= reach && steps > reach; n++) {
                const following = [];
                for (const [cx, cz] of front) {
                    if (edge(cx, cz)) { steps = n; break; }
                    for (const [ex, ez] of FLAT) {
                        const key = `${cx + ex},${cz + ez}`;
                        if (seen.has(key) || !open(cx + ex, cz + ez)) continue;
                        seen.add(key);
                        following.push([cx + ex, cz + ez]);
                    }
                }
                front = following;
            }
            if (steps < best) { best = steps; ways = [[dx, dz]]; } else if (steps === best) ways.push([dx, dz]);
        }
        return ways;
    }

    // Water meeting lava turns to stone. Returns true when this block is gone.
    meet(kind, block, x, y, z) {
        const { world, get } = this;
        for (const [dx, dy, dz] of AROUND.slice(1)) {
            const other = BLOCKS[get(x + dx, y + dy, z + dz)];
            if (!other || !other.liquid || other.liquid === kind) continue;
            const lavaHere = kind === 'lava';
            const lava = lavaHere ? block : other;
            const at = lavaHere ? [x, y, z] : [x + dx, y + dy, z + dz];
            world.set(...at, lava.level ? ID.cobble : ID.obsidian);
            world.onSizzle(...at);
            if (lavaHere) return true;
        }
        return false;
    }
}
