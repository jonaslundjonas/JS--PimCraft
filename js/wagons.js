import { glue } from './entities/bake.js';
import { AIR, BLOCKS } from './world/blocks.js';
import { finish } from './world/furniture.js';
import { WAGON } from './world/machines.js';
import { STEP, endsOf, follow, isTrack } from './world/rails.js';

const SPEED = { flat: 6.5, up: 5, down: 11 };
const WAIT = 3;                 // seconds at a stop
const MOST = 30;
const ROOM = 1.15;              // between two wagons
const SIT = 0.42;

// Mining wagons. They run by themselves, turn back at a track stop, and take you along.
export class Wagons {
    constructor(scene, world, mobs, player) {
        Object.assign(this, { scene, world, mobs, player });
        this.list = [];
        this.at = (x, y, z) => { const id = world.get(x, y, z); return id === AIR ? null : BLOCKS[id]; };
        const boxes = finish(WAGON, 0).map(([x0, y0, z0, x1, y1, z1, paint]) => {
            const box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ color: paint.hex }));
            box.position.set((x0 + x1) / 2 - 0.5, (y0 + y1) / 2, (z0 + z1) / 2 - 0.5);
            return box;
        });
        this.geometry = glue(boxes);
        this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
        this.onSound = () => {};        // (name, position)
        this.onEnd = () => {};          // (wagon), at the end of a track without a stop
    }

    clear() {
        this.list.forEach(w => this.scene.remove(w.mesh));
        this.list = [];
    }

    describe() { return this.list.map(w => [w.x, w.y, w.z]); }
    restore(list) { for (const [x, y, z] of list.slice(0, MOST)) this.make(x, y, z, 0); }

    // Returns why not, or null.
    add(x, y, z, look) {
        if (this.list.length >= MOST) return `${MOST} WAGONS IS THE MOST`;
        if (this.list.some(w => Math.hypot(w.mesh.position.x - x - 0.5, w.mesh.position.y - y, w.mesh.position.z - z - 0.5) < ROOM)) return 'THERE IS A WAGON ALREADY';
        const w = this.make(x, y, z, look);
        this.onSound('clank', w.mesh.position);
        return null;
    }

    // look: the way it starts, if the track goes there.
    make(x, y, z, look) {
        const mesh = new THREE.Mesh(this.geometry, this.material);
        mesh.castShadow = true;
        mesh.rotation.order = 'YXZ';
        this.scene.add(mesh);
        const block = this.at(x, y, z), ends = isTrack(block) ? endsOf(block) : [[0, 0]];
        const to = Math.max(0, ends.findIndex(e => e[0] === look));
        const w = { mesh, x, y, z, from: ends.length > 1 ? 1 - to : 0, part: 0.5, speed: 0, wait: 0, yaw: null, turned: 0, rattle: 0, fall: 0, ended: false };
        mesh.position.set(x + 0.5, y + 0.1, z + 0.5);
        this.list.push(w);
        this.pose(w);
        return w;
    }

    remove(w) {
        if (this.player.seat?.ride === w) this.player.stand();
        this.scene.remove(w.mesh);
        this.list = this.list.filter(o => o !== w);
    }

    // The closest wagon a ray hits, as { wagon, distance, point }, or null.
    raycast(origin, direction, most) {
        const ray = new THREE.Ray(origin, direction), point = new THREE.Vector3();
        let best = null;
        for (const wagon of this.list) {
            if (!wagon.mesh.visible || this.player.seat?.ride === wagon) continue;
            const p = wagon.mesh.position;
            const box = new THREE.Box3(new THREE.Vector3(p.x - 0.48, p.y, p.z - 0.48), new THREE.Vector3(p.x + 0.48, p.y + 0.85, p.z + 0.48));
            if (!ray.intersectBox(box, point)) continue;
            const distance = point.distanceTo(origin);
            if (distance <= most && (!best || distance < best.distance)) best = { wagon, distance, point: point.clone() };
        }
        return best;
    }

    ride(w) {
        this.player.ride(w);
        if (w.ended) this.turnBack(w);
        w.wait = Math.min(w.wait, 0.6);
        this.onSound('clank', w.mesh.position);
    }

    track(w) {
        const block = this.at(w.x, w.y, w.z);
        return isTrack(block) ? block : null;
    }

    // Two ends for a rail. In a stop it runs from the open end to the middle.
    way(w, block) {
        const ends = endsOf(block), stop = ends.length < 2;
        if (stop) return { stop, from: w.from ? null : ends[0], to: w.from ? ends[0] : null };
        return { stop, from: ends[w.from] || ends[0], to: ends[1 - w.from] || ends[1] };
    }

    turnBack(w) {
        w.from = 1 - w.from;
        w.part = 1 - w.part;
        w.ended = false;
        w.turned ^= 1;              // it does not turn around, it drives backwards
    }

    update(dt) {
        for (const w of this.list) {
            w.mesh.visible = this.world.isLoaded(w.x, w.z);
            if (!w.mesh.visible) continue;
            const block = this.track(w);
            if (block) this.run(w, block, dt); else this.drop(w, dt);
        }
        const { seat } = this.player;
        if (seat?.ride) this.takeAlong(seat);
    }

    // The track under it is gone.
    drop(w, dt) {
        const p = w.mesh.position;
        w.speed = 0;
        if (this.world.isSolid(w.x, Math.floor(p.y - 0.02), w.z) || p.y < -60) { w.fall = 0; return; }
        w.fall += 30 * dt;
        p.y -= Math.min(0.4, w.fall * dt);
        if (this.world.isSolid(w.x, Math.floor(p.y), w.z)) p.y = Math.floor(p.y) + 1;
        w.y = Math.floor(p.y + 0.01);
    }

    run(w, block, dt) {
        w.fall = 0;
        if (w.wait > 0) {
            w.wait -= dt;
            if (w.wait <= 0) { this.turnBack(w); this.onSound('clank', w.mesh.position); }
            this.pose(w);
            return;
        }
        if (w.ended) { this.pose(w); return; }
        const rise = this.rise(w, block);
        const wanted = rise > 0 ? SPEED.up : rise < 0 ? SPEED.down : SPEED.flat;
        w.speed += (wanted - w.speed) * Math.min(1, dt * (wanted > w.speed ? 1.6 : 1));
        if (this.blockedBy(w)) { w.speed = 0; this.pose(w); return; }
        let left = w.speed * dt;
        for (let i = 0; i < 4 && left > 0; i++) {
            const here = this.track(w);
            if (!here) break;
            const way = this.way(w, here), long = this.length(way);
            const end = way.stop && !way.to;
            const next = end ? null : follow(this.at, w, way.to);
            const last = end || next ? 1 : 0.55;        // no more track: stays on the last piece
            const step = Math.min(left, Math.max(0, last - w.part) * long);
            w.part += step / long;
            left -= step;
            if (w.part < last - 1e-6) break;
            if (end) {
                w.wait = WAIT;
                w.speed = 0;
                this.onSound('ding', w.mesh.position);
                break;
            }
            if (!next) { w.ended = true; w.speed = 0; this.onSound('clank', w.mesh.position); this.onEnd(w); break; }
            Object.assign(w, { x: next.x, y: next.y, z: next.z, from: next.end, part: 0 });
        }
        w.rattle -= w.speed * dt;
        if (w.rattle <= 0) { w.rattle = 2.4; this.onSound('rattle', w.mesh.position); }
        this.pose(w);
        this.shove(w);
    }

    rise(w, block) {
        const { from, to } = this.way(w, block);
        return (to ? to[1] : 0) - (from ? from[1] : 0);
    }

    length({ stop, from, to }) {
        if (stop) return 0.5;
        if (from[0] % 2 !== to[0] % 2) return 0.785;
        return from[1] || to[1] ? 1.414 : 1;
    }

    // Place and direction on the track. part: 0 where it came in, 1 where it leaves.
    spot(w, block) {
        const way = this.way(w, block), { from, to } = way, t = w.part;
        const edge = e => [0.5 + STEP[e[0]][0] * 0.5, e[1], 0.5 + STEP[e[0]][1] * 0.5];
        const a = from ? edge(from) : [0.5, 0, 0.5], b = to ? edge(to) : [0.5, 0, 0.5];
        if (from && to && from[0] % 2 !== to[0] % 2) {
            // A quarter of a circle around the corner between both ends.
            const cx = 0.5 + (STEP[from[0]][0] + STEP[to[0]][0]) * 0.5, cz = 0.5 + (STEP[from[0]][1] + STEP[to[0]][1]) * 0.5;
            const angle = t * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
            return { x: cx + (a[0] - cx) * c + (b[0] - cx) * s, y: 0, z: cz + (a[2] - cz) * c + (b[2] - cz) * s, dx: -(a[0] - cx) * s + (b[0] - cx) * c, dy: 0, dz: -(a[2] - cz) * s + (b[2] - cz) * c };
        }
        return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, dx: b[0] - a[0], dy: b[1] - a[1], dz: b[2] - a[2] };
    }

    pose(w) {
        const block = this.track(w);
        if (!block) return;
        const s = this.spot(w, block), long = Math.hypot(s.dx, s.dz) || 1;
        w.mesh.position.set(w.x + s.x, w.y + s.y + 0.02, w.z + s.z);
        w.way = { x: s.dx / long, z: s.dz / long };
        const sign = w.turned ? -1 : 1;
        // Rails on a turntable turn, and so does the wagon.
        const table = this.world.spinners.find(t => t.cells.has(`${w.x},${w.y},${w.z}`));
        if (table) { table.turn(w.mesh.position, 1); table.turnWay(w.way, 1); }
        const yaw = Math.atan2(s.dx * sign, s.dz * sign) + (table ? table.angle : 0);
        w.swing = w.yaw === null ? 0 : Math.atan2(Math.sin(yaw - w.yaw), Math.cos(yaw - w.yaw));
        w.yaw = yaw;
        w.mesh.rotation.set(-Math.atan2(s.dy * sign, long), yaw, 0);
    }

    // Another wagon ahead.
    blockedBy(w) {
        const p = w.mesh.position;
        for (const o of this.list) {
            if (o === w || !o.way) continue;
            const q = o.mesh.position, dx = q.x - p.x, dz = q.z - p.z;
            if (Math.hypot(dx, q.y - p.y, dz) > ROOM || dx * w.way.x + dz * w.way.z <= 0.1) continue;
            // Behind a slower one it waits; one that stands still or comes closer sends it back.
            if (o.wait <= 0 && !o.ended && dx * o.way.x + dz * o.way.z > -0.1) return true;
            this.turnBack(w);
            this.onSound('clank', p);
            return false;
        }
        return false;
    }

    // Everybody on the track jumps aside; enemies get hurt.
    shove(w) {
        if (w.speed < 2) return;
        const p = w.mesh.position;
        for (const mob of [...this.mobs.list]) {
            if (mob.bubble || mob.roams || Math.hypot(mob.pos.x - p.x, mob.pos.z - p.z) > 0.6 + mob.half || Math.abs(mob.pos.y - p.y) > 0.9) continue;
            const side = Math.sign((mob.pos.x - p.x) * w.way.z - (mob.pos.z - p.z) * w.way.x) || 1;
            const way = new THREE.Vector3(w.way.z * side + w.way.x * 0.4, 0, -w.way.x * side + w.way.z * 0.4);
            if (!mob.friendly) { this.mobs.hurt(mob, 2, way, 8, 7); continue; }
            mob.pos.x += way.x * 0.25;
            mob.pos.z += way.z * 0.25;
            if (mob.onGround) mob.velocity.y = 5;
        }
    }

    takeAlong(seat) {
        const w = seat.ride, { player } = this, p = w.mesh.position;
        player.pos.set(p.x, p.y + SIT, p.z);
        player.yawObject.rotation.y += w.swing || 0;
        w.swing = 0;
        player.syncCamera();
    }
}
