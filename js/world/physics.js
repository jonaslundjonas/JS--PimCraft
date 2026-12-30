const EPS = 1e-4;
const MAX_STEP = 0.4;       // never move further than this between checks

// Bodies are boxes: pos is the middle of the feet, half is half the width.
export function boxHitsWorld(world, x, y, z, half, height) {
    const x1 = Math.floor(x + half), z1 = Math.floor(z + half), y1 = Math.floor(y + height);
    for (let bx = Math.floor(x - half); bx <= x1; bx++) {
        for (let bz = Math.floor(z - half); bz <= z1; bz++) {
            for (let by = Math.floor(y); by <= y1; by++) {
                if (world.isSolid(bx, by, bz)) return true;
            }
        }
    }
    return false;
}

// Moves a body and stops it at walls, floors and ceilings.
// stepHeight > 0 lets a body on the ground walk up that many blocks.
export function moveBody(world, pos, vel, half, height, dt, stepHeight = 0, grounded = false) {
    const result = { ground: false, ceiling: false, wallX: false, wallZ: false, stepped: 0 };
    const longest = Math.max(Math.abs(vel.x), Math.abs(vel.y), Math.abs(vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(longest / MAX_STEP));
    const h = dt / steps;
    const hits = () => boxHitsWorld(world, pos.x, pos.y, pos.z, half, height);

    const horizontal = (axis, flag) => {
        const v = vel[axis];
        if (v === 0 || result[flag]) return;
        pos[axis] += v * h;
        if (!hits()) return;
        if (stepHeight && (grounded || result.ground)) {
            const y = pos.y;
            pos.y = Math.floor(y + EPS) + stepHeight;
            if (!hits()) { result.stepped += pos.y - y; return; }
            pos.y = y;
        }
        pos[axis] = v > 0
            ? Math.floor(pos[axis] + half) - half - EPS
            : Math.floor(pos[axis] - half) + 1 + half + EPS;
        result[flag] = true;
    };

    for (let i = 0; i < steps; i++) {
        horizontal('x', 'wallX');
        horizontal('z', 'wallZ');
        if (vel.y !== 0) {
            pos.y += vel.y * h;
            if (hits()) {
                if (vel.y < 0) {
                    pos.y = Math.floor(pos.y) + 1;
                    result.ground = true;
                } else {
                    pos.y = Math.floor(pos.y + height) - height - EPS;
                    result.ceiling = true;
                }
                vel.y = 0;
            }
        }
    }
    return result;
}
