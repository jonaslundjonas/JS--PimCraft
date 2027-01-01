import { AIR, BLOCKS, wallsOf } from './blocks.js';

const EPS = 1e-4;
const MAX_STEP = 0.4;       // never move further than this between checks

// Calls visit(box) for every solid box that a body overlaps, as world coordinates.
function overlaps(world, x, y, z, half, height, visit) {
    const x1 = Math.floor(x + half), z1 = Math.floor(z + half), y1 = Math.floor(y + height);
    for (let bx = Math.floor(x - half); bx <= x1; bx++) {
        for (let bz = Math.floor(z - half); bz <= z1; bz++) {
            // One lower as well: a fence down there sticks out half a block.
            const y0 = Math.floor(y);
            for (let by = y0 - 1; by <= y1; by++) {
                const id = world.get(bx, by, bz);
                if (id === AIR) continue;
                const block = BLOCKS[id];
                if (!block.solid || (by < y0 && !block.tall)) continue;
                if (!block.boxes) { visit(bx, by, bz, bx + 1, by + 1, bz + 1); continue; }
                for (const b of wallsOf(block, world.getter, bx, by, bz)) {
                    if (x + half > bx + b[0] && x - half < bx + b[3] && z + half > bz + b[2] && z - half < bz + b[5]
                        && y + height > by + b[1] && y < by + b[4]) {
                        visit(bx + b[0], by + b[1], bz + b[2], bx + b[3], by + b[4], bz + b[5]);
                    }
                }
            }
        }
    }
}

// Bodies are boxes: pos is the middle of the feet, half is half the width.
export function boxHitsWorld(world, x, y, z, half, height) {
    let hit = false;
    overlaps(world, x, y, z, half, height, () => { hit = true; });
    return hit;
}

// Would a body be in the way of this block?
export function bodyInBlock(block, bx, by, bz, pos, half, height) {
    if (!block.solid) return false;
    return (block.walls || block.boxes || [[0, 0, 0, 1, 1, 1]]).some(b => pos.x + half > bx + b[0] && pos.x - half < bx + b[3]
        && pos.z + half > bz + b[2] && pos.z - half < bz + b[5] && pos.y + height > by + b[1] && pos.y < by + b[4] - EPS);
}

// Moves a body and stops it at walls, floors and ceilings.
// stepHeight > 0 lets a body on the ground walk up that far, such as onto a stair.
export function moveBody(world, pos, vel, half, height, dt, stepHeight = 0, grounded = false) {
    const table = world.spinnerAt(pos);
    if (!table) return moveStraight(world, pos, vel, half, height, dt, stepHeight, grounded);

    // On a turntable: everything is turned back, moved there, and turned again.
    const { x, y, z } = pos;
    table.turn(pos, -1);
    table.turnWay(vel, -1);
    const result = moveStraight(table.view, pos, vel, half, height, dt, stepHeight, grounded);
    table.turn(pos, 1);
    table.turnWay(vel, 1);
    // It is round, also where its blocks leave a corner open.
    if (pos.y < table.y + 1 && Math.hypot(pos.x - table.mx, pos.z - table.mz) < table.radius) {
        pos.y = table.y + 1;
        vel.y = Math.max(0, vel.y);
        result.ground = true;
    }
    // The walls around it stand still.
    const still = (px, py, pz) => !boxHitsWorld(world.still, px, py, pz, half, height);
    if (!still(pos.x, pos.y, pos.z) && still(x, y, z)) {
        pos.x = x;
        pos.z = z;
        result.wallX = result.wallZ = true;
        if (!still(x, pos.y, z)) { pos.y = y; vel.y = Math.min(0, vel.y); }
    }
    return result;
}

function moveStraight(world, pos, vel, half, height, dt, stepHeight, grounded) {
    const result = { ground: false, ceiling: false, wallX: false, wallZ: false, stepped: 0 };
    const longest = Math.max(Math.abs(vel.x), Math.abs(vel.y), Math.abs(vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(longest / MAX_STEP));
    const h = dt / steps;
    const hits = () => boxHitsWorld(world, pos.x, pos.y, pos.z, half, height);

    const horizontal = (axis, flag) => {
        const v = vel[axis];
        if (v === 0 || result[flag]) return;
        pos[axis] += v * h;
        let hit = false, top = -Infinity, limit = v > 0 ? Infinity : -Infinity;
        overlaps(world, pos.x, pos.y, pos.z, half, height, (x0, y0, z0, x1, y1, z1) => {
            hit = true;
            top = Math.max(top, y1);
            limit = v > 0 ? Math.min(limit, axis === 'x' ? x0 : z0) : Math.max(limit, axis === 'x' ? x1 : z1);
        });
        if (!hit) return;
        const rise = top - pos.y;
        if (rise > 0 && rise <= stepHeight + 0.01 && (grounded || result.ground)) {
            const y = pos.y;
            pos.y = top;
            if (!hits()) { result.stepped += rise; return; }
            pos.y = y;
        }
        pos[axis] = v > 0 ? limit - half - EPS : limit + half + EPS;
        result[flag] = true;
    };

    for (let i = 0; i < steps; i++) {
        horizontal('x', 'wallX');
        horizontal('z', 'wallZ');
        if (vel.y !== 0) {
            const down = vel.y < 0;
            pos.y += vel.y * h;
            let hit = false, limit = down ? -Infinity : Infinity;
            overlaps(world, pos.x, pos.y, pos.z, half, height, (x0, y0, z0, x1, y1) => {
                hit = true;
                limit = down ? Math.max(limit, y1) : Math.min(limit, y0);
            });
            if (hit) {
                pos.y = down ? limit : limit - height - EPS;
                result[down ? 'ground' : 'ceiling'] = true;
                vel.y = 0;
            }
        }
    }
    return result;
}
