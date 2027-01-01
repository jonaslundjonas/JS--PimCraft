import { AIR, BLOCKS, DIRECTIONS, ID } from './blocks.js';
import { columnsOf } from './machines.js';
import { endsOf, follow, lay, nameOfStop, STEP, tooHighForStop } from './rails.js';

const SIDES = ['n', 'e', 's', 'w'];
const named = (base, dir) => ID[dir ? `${base}_${SIDES[dir]}` : base];

// The direction someone looks in, as 0..3.
export function facing(yaw) {
    const x = -Math.sin(yaw), z = -Math.cos(yaw);
    return Math.abs(x) > Math.abs(z) ? (x > 0 ? 1 : 3) : (z > 0 ? 2 : 0);
}

const free = (world, x, y, z) => { const id = world.get(x, y, z); return id === AIR || BLOCKS[id].liquid !== null; };
const isFull = (world, x, y, z) => { const id = world.get(x, y, z); return id !== AIR && BLOCKS[id].solid && !BLOCKS[id].boxes; };

// Works out what to put where. Returns a list of { x, y, z, id }, or a reason as text.
export function plan(world, item, hit, yaw) {
    const [nx, ny, nz] = hit.normal;
    const aimed = BLOCKS[hit.id];
    // A slab on top of the same slab becomes a whole block.
    if (item.kind === 'slab' && aimed.item === item.name && (aimed.upper ? ny < 0 : ny > 0)) {
        return [{ x: hit.x, y: hit.y, z: hit.z, id: ID[item.name.replace('slab_', '')] }];
    }

    // A stop on the last rail takes its place.
    if (item.kind === 'stop' && aimed.kind === 'rail') return endTrack(world, hit, facing(yaw));
    const x = hit.x + nx, y = hit.y + ny, z = hit.z + nz;
    if (!free(world, x, y, z)) return 'NO ROOM HERE';
    const look = facing(yaw);
    const wall = DIRECTIONS.findIndex(d => d[0] === -nx && d[2] === -nz);   // -1 when aiming at a floor
    let id = item.id;

    switch (item.kind) {
        case 'stairs': id = named(item.name, look); break;
        case 'gate': id = ID[look % 2 ? 'gate_e' : 'gate']; break;
        case 'slab': {
            const high = ny < 0 || (ny === 0 && hit.point.y - Math.floor(hit.point.y) > 0.5);
            if (high) id = ID[`${item.name}_top`];
            break;
        }
        case 'torch':
            if (wall >= 0) id = ID[`torch_${SIDES[wall]}`];
            else if (ny < 0) return 'TORCHES NEED A FLOOR OR A WALL';
            break;
        case 'ladder':
            if (wall < 0 || !isFull(world, hit.x, hit.y, hit.z)) return 'LADDERS NEED A WALL';
            id = named('ladder', wall);
            break;
        case 'window': {
            // Line up with a window that is already there.
            const near = [[0, 1, 0], [0, -1, 0], ...DIRECTIONS].map(d => BLOCKS[world.get(x + d[0], y + d[1], z + d[2])])
                .find(b => b && b.kind === 'window');
            id = near ? near.id : named('window', look % 2);
            break;
        }
        case 'rail':
        case 'stop': {
            if (!flatTop(world, x, y - 1, z)) return 'RAILS NEED SOLID GROUND';
            const stop = item.kind === 'stop', track = lay(blockAt(world), x, y, z, look, stop).map(c => ({ ...c, id: ID[c.name] }));
            const joined = STEP.some((_, dir) => follow(blockAt(world), { x, y, z }, [dir, 0])) || track.length > 1;
            if (stop && !joined && tooHighForStop(blockAt(world), x, y, z)) return 'A STOP MUST BE LEVEL WITH THE LAST RAIL';
            return track;
        }
        case 'table': return roundTable(world, item, { x, y, z }, ny ? DIRECTIONS[look] : hit.normal);
        case 'furniture': return furnish(world, item, { x, y, z }, hit, wall, look);
        case 'door': {
            if (!free(world, x, y + 1, z)) return 'A DOOR NEEDS TWO BLOCKS OF HEIGHT';
            const below = world.get(x, y - 1, z);
            if (below === AIR || !BLOCKS[below].solid) return 'A DOOR NEEDS A FLOOR';
            return [{ x, y, z, id: doorId(look, false, false) }, { x, y: y + 1, z, id: doorId(look, true, false) }];
        }
    }
    return [{ x, y, z, id }];
}

const blockAt = world => (x, y, z) => { const id = world.get(x, y, z); return id === AIR ? null : BLOCKS[id]; };

function endTrack(world, { x, y, z, id }, look) {
    const at = blockAt(world), used = endsOf(BLOCKS[id]).filter(e => follow(at, { x, y, z }, e));
    if (used.length > 1) return 'PUT THE STOP AT THE END OF THE TRACK';
    if (endsOf(BLOCKS[id]).some(e => e[1])) return 'PUT THE STOP ON A FLAT PIECE';
    return [{ x, y, z, id: ID[nameOfStop(used.length ? (used[0][0] + 2) % 4 : look)] }];
}

// Its edge comes where you point, so you do not stand in the way.
function roundTable(world, item, { x, y, z }, way) {
    const { size } = item.machine, r = Math.floor(size / 2), cx = x + way[0] * r, cz = z + way[2] * r;
    const cells = columnsOf(size).map(([dx, dz]) => ({ x: cx + dx, y, z: cz + dz, id: dx || dz ? ID.turntable_part : item.id }));
    if (cells.some(c => BLOCKS[world.get(c.x, y - 1, c.z)]?.kind === 'table')) return 'A TURNTABLE CANNOT STAND ON ANOTHER ONE';
    return cells.every(c => free(world, c.x, c.y, c.z)) ? cells : `IT NEEDS A FREE SPACE OF ${size} BY ${size}`;
}

// The middle of the turntable that this block belongs to, or null.
export function middleOf(world, x, y, z) {
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
        const what = BLOCKS[world.get(x + dx, y, z + dz)]?.machine;
        if (what?.table && columnsOf(what.size).some(c => c[0] === -dx && c[1] === -dz)) return { x: x + dx, y, z: z + dz, ...what };
    }
    return null;
}

// Furniture: some of it needs a wall, a ceiling or a flat top, and big pieces take two blocks.
function furnish(world, item, { x, y, z }, hit, wall, look) {
    const { on, turns } = item.furniture;
    const [, ny] = hit.normal;
    let dir = turns === false ? 0 : look;
    if (on === 'wall') {
        if (wall < 0 || !isFull(world, hit.x, hit.y, hit.z)) return 'HANG IT ON A WALL';
        dir = wall;
    } else if (on === 'window' && wall >= 0) dir = wall;
    else if (on === 'ceiling' && (ny >= 0 || !isFull(world, hit.x, hit.y, hit.z))) return 'HANG IT FROM THE CEILING';
    else if (on === 'top' && !flatTop(world, x, y - 1, z)) return 'IT NEEDS A FLAT TOP TO STAND ON';
    const block = BLOCKS[named(item.name, dir)], cells = [{ x, y, z, id: block.id }];
    if (block.pair) {
        const [dx, dy, dz] = block.pair.step;
        if (!free(world, x + dx, y + dy, z + dz)) return dy ? 'IT NEEDS TWO BLOCKS OF HEIGHT' : 'IT NEEDS TWO BLOCKS OF ROOM';
        cells.push({ x: x + dx, y: y + dy, z: z + dz, id: ID[block.pair.name] });
    }
    return cells;
}

function flatTop(world, x, y, z) {
    const id = world.get(x, y, z);
    if (id === AIR || !BLOCKS[id].solid) return false;
    const walls = BLOCKS[id].walls || BLOCKS[id].boxes;
    return !walls || walls.some(b => b[4] > 0.98 && b[3] - b[0] > 0.5 && b[5] - b[2] > 0.5);
}

// Both halves of something switched on or off, or an empty list.
export function switched({ x, y, z, id }) {
    const { swap, pair } = BLOCKS[id];
    if (!swap) return [];
    const cells = [{ x, y, z, id: ID[swap] }];
    if (pair) cells.push({ x: x + pair.step[0], y: y + pair.step[1], z: z + pair.step[2], id: ID[BLOCKS[ID[swap]].pair.name] });
    return cells;
}

function doorId(dir, upper, open) {
    return BLOCKS.find(b => b && b.kind === 'door' && b.dir === dir && b.upper === upper && b.open === open).id;
}

// A door (both halves) or gate, opened or closed.
export function toggled({ x, y, z, id }) {
    const { kind, dir, upper, open } = BLOCKS[id];
    if (kind === 'gate') return [{ x, y, z, id: BLOCKS.find(b => b && b.kind === 'gate' && b.dir === dir && b.open !== open).id }];
    const low = upper ? y - 1 : y;
    return [{ x, y: low, z, id: doorId(dir, false, !open) }, { x, y: low + 1, z, id: doorId(dir, true, !open) }];
}

// Everything that disappears together with a block: the other half of a door,
// and torches and ladders that were hanging on it.
export function alsoRemoved(world, x, y, z, id) {
    const list = [];
    const block = BLOCKS[id];
    if (block.pair) {
        const [dx, dy, dz] = block.pair.step;
        if (world.get(x + dx, y + dy, z + dz) === ID[block.pair.name]) list.push([x + dx, y + dy, z + dz], ...hanging(world, x + dx, y + dy, z + dz));
    }
    if (block.kind === 'table') {
        const middle = middleOf(world, x, y, z);
        if (middle) for (const [dx, dz] of columnsOf(middle.size)) list.push([middle.x + dx, y, middle.z + dz]);
    }
    return [...list, ...hanging(world, x, y, z, block)];
}

// What stands or hangs on a block.
function hanging(world, x, y, z, block = null) {
    const list = [];
    if (block?.kind === 'door') list.push([x, block.upper ? y - 1 : y + 1, z]);
    for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], ...DIRECTIONS]) {
        const other = BLOCKS[world.get(x + dx, y + dy, z + dz)];
        const s = other && other.support;
        if (s && s[0] === -dx && s[1] === -dy && s[2] === -dz) list.push([x + dx, y + dy, z + dz]);
        if (dy === 1 && other && other.kind === 'door' && !other.upper) list.push([x, y + 1, z], [x, y + 2, z]);
    }
    return list;
}
