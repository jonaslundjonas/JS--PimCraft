// How rails find each other. A rail has two ends; each end is [direction, up]:
// up is how many blocks higher that end is than the rail itself.
// The ids of blocks are not needed here: every rail knows its own name.
export const SIDES = ['n', 'e', 's', 'w'];
export const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];        // x, z
const back = dir => (dir + 2) % 4;

export const STEEPEST = 4;              // blocks up in one piece: that climbs a cliff
const STEEPEST_BEND = 2;                // the same for a curve, and for the bottom of a valley

// Every shape there is, by name: its two ends. The plain names are the oldest ones.
export const SHAPES = { ns: [[0, 0], [2, 0]], ew: [[1, 0], [3, 0]] };
SIDES.forEach((s, dir) => {
    for (let up = 1; up <= STEEPEST; up++) SHAPES[`up${up > 1 ? up : ''}_${s}`] = [[dir, up], [back(dir), 0]];
    const next = (dir + 1) % 4, curve = s + SIDES[next];
    SHAPES[curve] = [[dir, 0], [next, 0]];
    for (let up = 1; up <= STEEPEST_BEND; up++) {
        SHAPES[`${curve}_${s}${up}`] = [[dir, up], [next, 0]];
        SHAPES[`${curve}_${SIDES[next]}${up}`] = [[dir, 0], [next, up]];
    }
});
for (const [axis, a, b] of [['ns', 0, 2], ['ew', 1, 3]]) {
    for (let i = 1; i <= STEEPEST_BEND; i++) for (let j = 1; j <= STEEPEST_BEND; j++) SHAPES[`${axis}_${i}${j}`] = [[a, i], [b, j]];
}
const BY_ENDS = new Map();
for (const [name, [a, b]] of Object.entries(SHAPES)) for (const ends of [[a, b], [b, a]]) BY_ENDS.set(ends.join('|'), name);

export const isCurve = ([a, b]) => a[0] % 2 !== b[0] % 2;

// Height along the way from one end (part 0) to the other (part 1), and how steep it is there.
export function heightAt(from, to, part) {
    if (from && to) {                   // the bottom of a valley: down and up again
        const t = part * 2 - 1;
        return t < 0 ? [from * t * t, 4 * from * t] : [to * t * t, 4 * to * t];
    }
    return [from + (to - from) * part, to - from];
}

// A track stop has one end, on the side away from the bumper.
export const endsOf = block => block.machine.rail ? SHAPES[block.machine.rail] : [[back(block.machine.stop), 0]];
export const isTrack = block => !!block && (block.kind === 'rail' || block.kind === 'stop');
export const nameOfRail = shape => shape === 'ns' ? 'rail' : `rail_${shape}`;
export const nameOfStop = dir => dir ? `rail_stop_${SIDES[dir]}` : 'rail_stop';

// The shape with these one or two ends, or null when there is none.
const shapeWith = ([a, b]) => BY_ENDS.get([a, b || [back(a[0]), 0]].join('|')) || null;

// at(x, y, z) gives the block there, or null. Returns the piece of track that
// an end leads to, as { x, y, z, block, end }, or null.
export function follow(at, { x, y, z }, [dir, up]) {
    const nx = x + STEP[dir][0], nz = z + STEP[dir][1];
    // At the height of this end, or lower with an end that comes up to here.
    for (let down = 0; down <= STEEPEST; down++) {
        const ny = y + up - down, block = at(nx, ny, nz);
        if (!isTrack(block)) continue;
        const end = endsOf(block).findIndex(e => e[0] === back(dir) && e[1] === down);
        if (end >= 0) return { x: nx, y: ny, z: nz, block, end };
    }
    return null;
}

// Is there a loose end beside this place, but too high for a stop?
export function tooHighForStop(at, x, y, z) {
    return STEP.some(([dx, dz]) => {
        for (let up = 1; up <= STEEPEST; up++) {
            const spot = { x: x + dx, y: y + up, z: z + dz }, block = at(spot.x, spot.y, spot.z);
            if (isTrack(block) && endsOf(block).some(e => !follow(at, spot, e))) return true;
        }
        return false;
    });
}

const HEIGHTS = [0, 1, -1, 2, -2, 3, -3, 4, -4];

// Lays a rail or stop. Bends the loose ends next to it, so they join up, also
// when they are higher or lower. Returns a list of { x, y, z, name }.
export function lay(at, x, y, z, look, stop) {
    // A steep piece needs air above its lower end.
    const open = (cx, cy, cz, high) => { for (let i = 1; i <= high; i++) if (at(cx, cy + i, cz)?.solid) return false; return true; };
    const found = [];
    for (let dir = 0; dir < 4; dir++) {
        for (const up of HEIGHTS) {
            if (stop && up > 0) continue;
            const spot = { x: x + STEP[dir][0], y: y + up, z: z + STEP[dir][1] }, block = at(spot.x, spot.y, spot.z);
            if (!isTrack(block) || !(up > 0 ? open(x, y, z, up) : open(spot.x, spot.y, spot.z, -up))) continue;
            const wanted = [back(dir), Math.max(0, -up)], ends = endsOf(block);
            let name = null;
            if (!ends.some(e => e[0] === wanted[0] && e[1] === wanted[1])) {
                const used = ends.filter(e => follow(at, spot, e));
                if (block.kind === 'stop') name = used.length || wanted[1] ? null : nameOfStop(dir);
                else { const shape = used.length < 2 && shapeWith([...used, wanted]); name = shape ? nameOfRail(shape) : null; }
                if (!name) continue;
            }
            found.push({ dir, up, change: name && { ...spot, name } });
            break;
        }
    }
    // Track that already points here first, then straight ahead, then what is not so steep.
    const rank = f => (f.change ? 2 : 0) + (f.dir % 2 === look % 2 ? 0 : 1) + Math.abs(f.up) * 0.2;
    found.sort((a, b) => rank(a) - rank(b));
    const end = f => [f.dir, Math.max(0, f.up)];
    let chosen = found.slice(0, 1), shape = null;
    if (!stop) {
        let best = Infinity;
        for (const a of found) for (const b of found) {
            if (a === b || !shapeWith([end(a), end(b)])) continue;
            const score = rank(a) + rank(b) + (a.dir === back(b.dir) ? 0 : 1.5);
            if (score < best) { best = score; chosen = [a, b]; }
        }
        shape = chosen.length ? shapeWith(chosen.map(end)) : look % 2 ? 'ew' : 'ns';
    }
    const name = stop ? nameOfStop(chosen.length ? back(chosen[0].dir) : look) : nameOfRail(shape);
    return [{ x, y, z, name }, ...chosen.filter(f => f.change).map(f => f.change)];
}
