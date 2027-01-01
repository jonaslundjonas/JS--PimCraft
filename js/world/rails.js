// How rails find each other. A rail has two ends; each end is [direction, up]:
// up is 1 when that end is one block higher.
// The ids of blocks are not needed here: every rail knows its own name.
export const SIDES = ['n', 'e', 's', 'w'];
export const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];        // x, z
export const CURVES = ['ne', 'es', 'sw', 'wn'];
const back = dir => (dir + 2) % 4;

const SHAPES = { ns: [[0, 0], [2, 0]], ew: [[1, 0], [3, 0]] };
CURVES.forEach((name, dir) => { SHAPES[name] = [[dir, 0], [(dir + 1) % 4, 0]]; });
SIDES.forEach((s, dir) => { SHAPES[`up_${s}`] = [[dir, 1], [back(dir), 0]]; });

// A track stop has one end, on the side away from the bumper.
export const endsOf = block => block.machine.rail ? SHAPES[block.machine.rail] : [[back(block.machine.stop), 0]];
export const isTrack = block => !!block && (block.kind === 'rail' || block.kind === 'stop');
export const nameOfRail = shape => shape === 'ns' ? 'rail' : `rail_${shape}`;
export const nameOfStop = dir => dir ? `rail_stop_${SIDES[dir]}` : 'rail_stop';

// The shape with these one or two ends, or null when there is none.
function shapeWith(ends) {
    const [a, b] = ends;
    if (!b) return a[1] ? `up_${SIDES[a[0]]}` : a[0] % 2 ? 'ew' : 'ns';
    if (a[0] === back(b[0])) {
        if (a[1] && b[1]) return null;
        return a[1] ? `up_${SIDES[a[0]]}` : b[1] ? `up_${SIDES[b[0]]}` : a[0] % 2 ? 'ew' : 'ns';
    }
    if (a[1] || b[1] || a[0] === b[0]) return null;
    return CURVES.find((_, dir) => (a[0] === dir && b[0] === (dir + 1) % 4) || (b[0] === dir && a[0] === (dir + 1) % 4));
}

// at(x, y, z) gives the block there, or null. Returns the piece of track that
// an end leads to, as { x, y, z, block, end }, or null.
export function follow(at, { x, y, z }, [dir, up]) {
    const nx = x + STEP[dir][0], nz = z + STEP[dir][1];
    // At the same height, or the top of a slope that comes up to here.
    for (const down of [0, 1]) {
        const ny = y + up - down, block = at(nx, ny, nz);
        if (!isTrack(block)) continue;
        const end = endsOf(block).findIndex(e => e[0] === back(dir) && e[1] === down);
        if (end >= 0) return { x: nx, y: ny, z: nz, block, end };
    }
    return null;
}

// Lays a rail or stop. Bends the loose ends next to it, so they join up.
// Returns a list of { x, y, z, name }.
export function lay(at, x, y, z, look, stop) {
    const found = [];
    for (let dir = 0; dir < 4; dir++) {
        for (const up of stop ? [0, -1] : [0, 1, -1]) {
            const spot = { x: x + STEP[dir][0], y: y + up, z: z + STEP[dir][1] }, block = at(spot.x, spot.y, spot.z);
            if (!isTrack(block)) continue;
            const wanted = [back(dir), up === -1 ? 1 : 0], ends = endsOf(block);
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
    // Track that already points here first, then straight ahead.
    const rank = f => (f.change ? 2 : 0) + (f.dir % 2 === look % 2 ? 0 : 1);
    found.sort((a, b) => rank(a) - rank(b));
    const end = f => [f.dir, f.up === 1 ? 1 : 0];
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
