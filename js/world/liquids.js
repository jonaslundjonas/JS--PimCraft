import { WORLD_BOTTOM } from '../config.js';
import { AIR, BLOCKS, ID, LIQUIDS } from './blocks.js';

const FLAT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AROUND = [[0, 0, 0], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const MAX_PER_STEP = 500;
const BIGGEST_HOLE = 2500;      // blocks; anything larger counts as open land
const LEAKS = ['door', 'gate', 'fence'];        // a yard or a house is not a hole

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
// - a hole it falls into is filled to the edge, and not further
export class Liquids {
    constructor(world) {
        this.world = world;
        this.get = world.getter;
        this.waiting = {};
        this.timers = {};
        for (const kind in LIQUIDS) { this.waiting[kind] = new Map(); this.timers[kind] = 0; }
        this.jobs = [];                 // holes being filled
        this.tried = new Map();         // cell -> when it was last looked at
        this.calm = 0;                  // after the bucket: no refilling for a moment
        this.time = 0;
        world.onChange = (x, y, z) => this.wake(x, y, z);
    }

    clear() {
        for (const kind in LIQUIDS) this.waiting[kind].clear();
        this.jobs = [];
        this.last = null;
        this.tried.clear();
    }

    // --- Filling holes ---
    // Everything that is enclosed below some level, from the lowest block up.
    // cap: not higher than this. placed: put there by the player, so it may
    // rise above that block, up to the edge. Returns { cells, top } or null.
    hole(kind, x, y, z, cap, placed = null) {
        const { world, get } = this;
        const seen = new Set(), cells = [], columns = [];
        // 0: closed, 1: can be filled, 2: lets through but cannot be filled
        const look = (cx, cy, cz) => {
            const b = BLOCKS[get(cx, cy, cz)];
            if (washable(b) || (b.liquid === kind && b.level > 0)) return 1;
            return LEAKS.includes(b.kind) || b.connects || b.climb ? 2 : 0;
        };
        // All that can be reached from these blocks without going above the level.
        const spread = (queue, level) => {
            for (let i = 0; i < queue.length; i++) {
                const [cx, cy, cz] = queue[i];
                if (seen.size > BIGGEST_HOLE || cy < WORLD_BOTTOM || !world.isLoaded(cx, cz)) return false;
                for (const [dx, dy, dz] of AROUND.slice(1)) {
                    const nx = cx + dx, ny = cy + dy, nz = cz + dz, key = `${nx},${ny},${nz}`;
                    if (ny > level || seen.has(key)) continue;
                    const kindOf = look(nx, ny, nz);
                    if (!kindOf) continue;
                    seen.add(key);
                    if (kindOf === 1) cells.push([nx, ny, nz]);
                    columns.push([nx, ny, nz]);
                    queue.push([nx, ny, nz]);
                }
            }
            return true;
        };
        seen.add(`${x},${y},${z}`);
        columns.push([x, y, z]);
        if (!isSource(BLOCKS[get(x, y, z)], kind)) cells.push([x, y, z]);
        if (!spread([[x, y, z]], y)) return null;
        let top = y, good = cells.length, sealed = false;
        const counts = { [y]: good };
        let ledge = null;
        while (top < cap) {
            const next = columns.filter(c => c[1] === top && look(c[0], top + 1, c[2])).map(([cx, , cz]) => [cx, top + 1, cz]);
            if (!next.length) { sealed = true; break; }
            for (const n of next) {
                seen.add(n.join());
                columns.push(n);
                if (look(...n) === 1) cells.push(n);
            }
            const before = new Set(next.map(n => `${n[0]},${n[2]}`));
            if (!spread([...next], top + 1)) break;
            top++;
            good = counts[top] = cells.length;
            if (ledge === null && placed !== null && top > placed && columns.some(c => c[1] === top && !before.has(`${c[0]},${c[2]}`))) ledge = top;
        }
        // A closed room has no edge to fill up to: only its floor gets wet,
        // or the basin in that floor.
        if (sealed && placed !== null && top > placed) {
            top = Math.max(y, ledge === null ? placed : ledge - 1);
            good = counts[top];
        }
        return { cells: cells.slice(0, good).filter(c => c[1] <= top), top };
    }

    // Starts filling the hole around a block. origin: where the liquid comes from.
    fill(kind, [x, y, z], cap, origin, placed = null, remember = null) {
        const key = `${kind},${x},${y},${z}`;
        if (placed === null && this.time - (this.tried.get(key) ?? -9) < 3) return false;
        if (this.jobs.some(j => j.kind === kind && j.keys.has(`${x},${y},${z}`))) return false;
        this.tried.set(key, this.time);
        if (this.tried.size > 4000) this.tried.clear();
        const found = this.hole(kind, x, y, z, cap, placed);
        if (!found || !found.cells.length) return false;
        found.cells.sort((a, b) => a[1] - b[1]);        // from the bottom up
        this.jobs.push({
            kind, cells: found.cells, top: found.top, at: 0, origin, placed: placed !== null, remember,
            keys: new Set(found.cells.map(c => c.join())),
            step: Math.max(5, Math.ceil(found.cells.length / (kind === 'lava' ? 16 : 36)))
        });
        return true;
    }

    // The player poured a source here.
    poured(kind, x, y, z, remember) {
        const through = (cx, cy, cz) => {
            const b = BLOCKS[this.get(cx, cy, cz)];
            return washable(b) || (b.liquid === kind && b.level > 0);
        };
        let bottom = y;
        while (bottom - 1 >= WORLD_BOTTOM && through(x, bottom - 1, z)) bottom--;
        // What runs from here into a hole further on belongs to the same action.
        this.last = { kind, remember, time: this.time };
        this.fill(kind, [x, bottom, z], y + 60, [x, y, z], y, remember || (change => change()));
    }

    work(job) {
        const { world, get } = this, { kind, origin } = job;
        const from = BLOCKS[get(...origin)];
        if (!from || (from.liquid !== kind && from.spring !== kind)) {       // the tap was closed
            for (const cell of job.cells) this.waiting[kind].set(cell.join(), cell);
            return false;
        }
        if (job.remember) job.remember(() => this.put(job)); else this.put(job);
        if (job.at < job.cells.length) return true;
        // All of it went into the hole, so nothing is left above to run over.
        const [x, y, z] = origin;
        if (job.placed && y === job.top + 1 && from.level === 0 && isSource(BLOCKS[get(x, y - 1, z)], kind)) world.set(x, y, z, AIR);
        return false;
    }

    put(job) {
        for (let n = 0; n < job.step && job.at < job.cells.length; job.at++) {
            const [x, y, z] = job.cells[job.at], there = BLOCKS[this.get(x, y, z)];
            if (!washable(there) && !(there.liquid === job.kind && there.level > 0)) continue;
            this.world.set(x, y, z, ID[job.kind]);
            n++;
        }
    }

    // The source that feeds a flow, for the bucket. Null when it comes from a spring.
    sourceOf(kind, x, y, z) {
        const queue = [[x, y, z]], seen = new Set([`${x},${y},${z}`]);
        for (let i = 0; i < queue.length && i < 800; i++) {
            const cell = queue[i], b = BLOCKS[this.get(...cell)];
            if (b.level === 0) return cell;
            for (const [dx, dy, dz] of AROUND.slice(1)) {
                const next = [cell[0] + dx, cell[1] + dy, cell[2] + dz], key = next.join();
                if (seen.has(key) || BLOCKS[this.get(...next)]?.liquid !== kind) continue;
                seen.add(key);
                queue.push(next);
            }
        }
        return null;
    }

    // Looks again at a block and everything around it.
    wake(x, y, z) {
        for (const [dx, dy, dz] of AROUND) {
            const block = BLOCKS[this.get(x + dx, y + dy, z + dz)];
            const kind = block && (block.liquid || block.spring);
            if (kind) this.waiting[kind].set(`${x + dx},${y + dy},${z + dz}`, [x + dx, y + dy, z + dz]);
        }
    }

    update(dt) {
        this.time += dt;
        this.calm = Math.max(0, this.calm - dt);
        for (const kind in LIQUIDS) {
            this.timers[kind] -= dt;
            const busy = this.jobs.some(j => j.kind === kind);
            if (this.timers[kind] > 0 || (!this.waiting[kind].size && !busy)) continue;
            this.timers[kind] = LIQUIDS[kind].delay;
            this.looked = false;
            if (busy) this.jobs = this.jobs.filter(j => j.kind !== kind || this.work(j));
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

        // Inside a hole that is being filled, the filling decides.
        if (block.level && this.jobs.length && this.jobs.some(j => j.kind === kind && j.keys.has(`${x},${y},${z}`))) return;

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
        this.seekHole(kind, block, under, x, y, z);
        if (!source && (canFall || !held)) return;
        if (canFall && !block.spring) return;

        const next = strength(get, kind, x, y, z) - 1;
        if (next < 1) return;
        for (const [dx, dz] of block.spring ? FLAT : this.bestWays(kind, x, y, z)) this.pour(kind, x + dx, y, z + dz, next);
    }

    // Liquid that lands somewhere fills that hole up to where it came from; a
    // source fills what is open beside it at its own height. One look per step.
    seekHole(kind, block, under, x, y, z) {
        if (this.looked || this.calm > 0 || block.spring) return;
        const { get } = this;
        const rests = under && !washable(under) && !(under.liquid === kind && under.level > 0);
        if (!rests) return;
        if (block.level === 0) {
            if (!FLAT.some(([dx, dz]) => { const b = BLOCKS[get(x + dx, y, z + dz)]; return washable(b) || (b.liquid === kind && b.level > 0); })) return;
            this.looked = true;
            this.fill(kind, [x, y, z], y, [x, y, z]);
            return;
        }
        let top = y;
        while (top - y < 80 && (BLOCKS[get(x, top + 1, z)]?.liquid === kind || BLOCKS[get(x, top + 1, z)]?.spring === kind)) top++;
        if (top === y) return;
        this.looked = true;
        const { last } = this;
        const same = last && last.kind === kind && this.time - last.time < 15;
        this.fill(kind, [x, y, z], top, [x, top, z], null, same ? last.remember : null);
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
