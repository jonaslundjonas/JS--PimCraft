import { AIR, BLOCKS, DIRECTIONS, ID } from './blocks.js';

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
        case 'door': {
            if (!free(world, x, y + 1, z)) return 'A DOOR NEEDS TWO BLOCKS OF HEIGHT';
            const below = world.get(x, y - 1, z);
            if (below === AIR || !BLOCKS[below].solid) return 'A DOOR NEEDS A FLOOR';
            return [{ x, y, z, id: doorId(look, false, false) }, { x, y: y + 1, z, id: doorId(look, true, false) }];
        }
    }
    return [{ x, y, z, id }];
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
    if (block.kind === 'door') list.push([x, block.upper ? y - 1 : y + 1, z]);
    for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], ...DIRECTIONS]) {
        const other = BLOCKS[world.get(x + dx, y + dy, z + dz)];
        const s = other && other.support;
        if (s && s[0] === -dx && s[1] === -dy && s[2] === -dz) list.push([x + dx, y + dy, z + dz]);
        if (dy === 1 && other && other.kind === 'door' && !other.upper) list.push([x, y + 1, z], [x, y + 2, z]);
    }
    return list;
}
