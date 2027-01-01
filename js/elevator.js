import { AIR, BLOCKS, ID } from './world/blocks.js';
import { glue } from './entities/bake.js';

const SPEED = 4.5;
const MOST = 49;                // plates in one elevator
const TOP = 0.12;               // how thick the plate is: with you on it, it just fits in two blocks
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Plates next to each other are one elevator. While it moves it is not in the
// world, but a thing of its own that carries whoever stands on it.
export class Elevators {
    constructor(scene, world, player, mobs) {
        Object.assign(this, { scene, world, player, mobs });
        this.list = [];
        this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
        this.onSound = () => {};        // (name, position)
        this.onBoard = () => {};        // you stepped on one
        this.onStuck = () => {};        // (up), it cannot go there
        this.was = false;
        this.told = 0;
    }

    isPlate(x, y, z) { return !!BLOCKS[this.world.get(x, y, z)]?.machine?.lift; }

    // Puts everything that moves back into the world, at the nearest floor.
    settle() {
        for (const e of this.list) {
            e.y = this.isFree(e, Math.round(e.y)) ? Math.round(e.y) : e.at;
            this.land(e);
        }
        this.list = [];
    }

    clear() {
        for (const e of this.list) this.scene.remove(e.mesh);
        this.list = [];
        this.player.onLift = false;
    }

    isFree(e, y) { return e.cells.every(([x, z]) => this.world.get(x, y, z) === AIR); }

    plates(x, y, z) {
        const cells = [], seen = new Set(), queue = [[x, z]];
        while (queue.length && cells.length < MOST) {
            const [cx, cz] = queue.shift(), key = `${cx},${cz}`;
            if (seen.has(key) || !this.isPlate(cx, y, cz)) continue;
            seen.add(key);
            cells.push([cx, cz]);
            for (const [dx, dz] of AROUND) queue.push([cx + dx, cz + dz]);
        }
        return cells;
    }

    // target: the height to go to; without it, it goes on while you hold the button.
    start(x, y, z, way, target = null) {
        if (this.world.spinners.some(t => t.holds(x, y, z))) { this.onStuck(way > 0); return false; }      // not while it turns
        const cells = this.plates(x, y, z), e = { cells, y, at: y, to: y + way, way, target };
        if (!this.canGo(e, e.to)) { this.onStuck(way > 0); return false; }
        for (const [cx, cz] of cells) this.world.set(cx, y, cz, AIR);
        const boxes = [];
        for (const [cx, cz] of cells) for (const [x0, y0, z0, x1, y1, z1, paint] of BLOCKS[ID.elevator].boxes) {
            const box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ color: paint.hex }));
            box.position.set(cx - x + (x0 + x1) / 2, (y0 + y1) / 2, cz - z + (z0 + z1) / 2);
            boxes.push(box);
        }
        e.mesh = new THREE.Mesh(glue(boxes), this.material);
        boxes.forEach(b => b.geometry.dispose());
        e.mesh.castShadow = true;
        e.mesh.position.set(x, y, z);
        this.scene.add(e.mesh);
        this.list.push(e);
        this.onSound('motor', this.middle(e));
        return true;
    }

    middle(e) { return new THREE.Vector3(e.mesh.position.x + 0.5, e.y, e.mesh.position.z + 0.5); }

    over(e, p, half) { return e.cells.some(([x, z]) => p.x + half > x && p.x - half < x + 1 && p.z + half > z && p.z - half < z + 1); }

    bodies() { return [[this.player, 0.3, 1.8], ...this.mobs.list.filter(m => !m.roams).map(m => [m, m.half, m.height])]; }

    canGo(e, y) {
        if (!this.isFree(e, y)) return false;
        if (e.way > 0) return e.cells.every(([x, z]) => !this.world.isSolid(x, y + 1, z));
        // Never down on somebody.
        return !this.bodies().some(([b, half, height]) => b.pos.y < e.y - 0.1 && b.pos.y + height > y - 0.05 && this.over(e, b.pos, half));
    }

    land(e) {
        for (const [x, z] of e.cells) if (this.world.get(x, e.y, z) === AIR) this.world.set(x, e.y, z, ID.elevator);
        this.scene.remove(e.mesh);
        e.mesh.geometry.dispose();
    }

    // The button on the wall. floor: where you would stand.
    // Returns false when there is no elevator around.
    call(x, floor, z) {
        let best = null, least = Infinity;
        for (const e of this.list) if (e.cells.some(([cx, cz]) => Math.max(Math.abs(cx - x), Math.abs(cz - z)) <= 4)) { e.target = floor; return true; }
        for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = -80; dy <= 80; dy++) {
            const away = Math.hypot(dx, dz) * 10 + Math.abs(dy);
            if (away < least && this.isPlate(x + dx, floor + dy, z + dz)) { least = away; best = [x + dx, floor + dy, z + dz]; }
        }
        if (!best) return false;
        if (best[1] !== floor) this.start(...best, Math.sign(floor - best[1]), floor);
        else this.onSound('ding', new THREE.Vector3(best[0] + 0.5, best[1], best[2] + 0.5));
        return true;
    }

    update(dt, input) {
        const { player } = this;
        const wish = Number(input.ascend) - Number(input.descend);
        let riding = false;
        this.told = Math.max(0, this.told - dt);
        for (const e of [...this.list]) {
            const on = this.carries(e, player, 0.3);
            riding ||= on;
            e.y += e.way * SPEED * dt;
            if (e.way * (e.y - e.to) >= 0) this.arrive(e, on ? wish : 0);
            e.mesh.position.y = e.y;
            this.carry(e);
        }
        if (!riding && player.onGround && !player.flying && !player.seat) {
            const { x, y, z } = player.pos, cell = [Math.floor(x), Math.floor(y - 0.05), Math.floor(z)];
            riding = this.isPlate(...cell);
            if (riding && wish && !this.start(...cell, wish)) { /* no room */ }
        }
        player.onLift = riding;
        if (riding && !this.was && !this.told) { this.told = 20; this.onBoard(); }
        this.was = riding;
    }

    arrive(e, wish) {
        e.y = e.at = e.to;
        const more = e.target !== null ? Math.sign(e.target - e.y) : wish;
        // Somebody on board decides, also when it was called.
        const way = wish || more;
        if (wish && e.target !== null) e.target = null;
        e.way = way || e.way;
        if (way && this.canGo(e, e.y + way)) { e.to = e.y + way; return; }
        this.land(e);
        this.list = this.list.filter(o => o !== e);
        this.onSound('ding', this.middle(e));
    }

    carries(e, body, half) {
        const up = body.pos.y - (e.y + TOP);
        return !body.flying && up > -0.45 && up < 0.35 && body.velocity.y <= 0.5 && this.over(e, body.pos, half * 0.8);
    }

    carry(e) {
        for (const [body, half] of this.bodies()) {
            if (body.bubble || body.riding || body.seat?.ride || !this.carries(e, body, half)) continue;
            body.pos.y = e.y + TOP + 0.001;
            body.velocity.y = 0;
            body.onGround = true;
            if (body === this.player) body.syncCamera();
        }
    }
}
