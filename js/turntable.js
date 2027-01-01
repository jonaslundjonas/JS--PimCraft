import { AIR, BLOCKS } from './world/blocks.js';
import { Chunk } from './world/chunk.js';
import { chunkCoord } from './world/terrain.js';
import { buildSection } from './world/mesher.js';
import { columnsOf } from './world/machines.js';

const HIGH = 32;                // blocks on top that turn along
const HOME = 1.6;               // how fast it turns back to the start when you switch it off
const AROUND = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const TURN = Math.PI * 2;
const key = (x, y, z) => `${x},${y},${z}`;

// A round table that turns, with everything that is built on it. The blocks stay
// where they are in the world, so they can be saved and changed as always. They
// are only drawn turned, and whoever walks or aims there is turned back the same
// way first: see World.raycast and moveBody.
class Table {
    constructor(x, y, z, size) {
        Object.assign(this, { x, y, z, size });
        this.mx = x + 0.5;
        this.mz = z + 0.5;
        this.columns = new Set(columnsOf(size).map(([dx, dz]) => `${x + dx},${z + dz}`));
        this.radius = Math.max(...columnsOf(size).map(([dx, dz]) => Math.hypot(Math.abs(dx) + 0.5, Math.abs(dz) + 0.5)));
        this.cells = new Set();         // what turns along
        this.top = y + 1;
        this.angle = 0;
        this.spinning = false;
        this.stale = true;
        this.meshes = [];
    }

    hasColumn(x, z) { return this.columns.has(`${x},${z}`); }
    holds(x, y, z) { return this.hasColumn(x, z) && y > this.y && y <= this.y + HIGH; }

    // Around the middle. way 1: from the world as it is stored to how it looks; -1: back.
    turn(v, way) {
        const c = Math.cos(this.angle), s = Math.sin(this.angle) * way, x = v.x - this.mx, z = v.z - this.mz;
        v.x = this.mx + x * c + z * s;
        v.z = this.mz - x * s + z * c;
        return v;
    }

    turnWay(v, way) {
        const c = Math.cos(this.angle), s = Math.sin(this.angle) * way, { x, z } = v;
        v.x = x * c + z * s;
        v.z = -x * s + z * c;
        return v;
    }

    under({ x, y, z }) { return y > this.y + 0.9 && y < this.top + 3 && Math.hypot(x - this.mx, z - this.mz) < this.radius + 0.15; }
}

export class Turntables {
    constructor(scene, world, player, mobs) {
        Object.assign(this, { scene, world, player, mobs });
        this.tables = new Map();
        const changed = world.onChange;
        world.onChange = (x, y, z) => { changed(x, y, z); this.changed(x, y, z); };
    }

    clear() {
        for (const t of this.tables.values()) this.drop(t);
        this.tables.clear();
        this.world.spinners = [];
    }

    // After loading: every table was put there by a player, so it is in the edits.
    scan() {
        this.clear();
        for (const list of this.world.edits.values()) for (const [at, id] of list) {
            if (BLOCKS[id]?.machine?.table) this.add(...at.split(',').map(Number), BLOCKS[id].machine.size);
        }
    }

    add(x, y, z, size) { this.tables.set(key(x, y, z), new Table(x, y, z, size)); }

    changed(x, y, z) {
        const at = key(x, y, z), what = BLOCKS[this.world.get(x, y, z)]?.machine, old = this.tables.get(at);
        if (what?.table && (!old || old.size !== what.size)) this.add(x, y, z, what.size);
        else if (!what?.table && old) { this.stop(old); this.drop(old); this.tables.delete(at); }
        for (const t of this.tables.values()) if (t.holds(x, y, z)) t.stale = true;
    }

    drop(t) {
        if (t.disc) { this.scene.remove(t.disc); t.disc.geometry.dispose(); }
        this.empty(t);
        if (t.group) this.scene.remove(t.group);
        t.disc = t.group = null;
    }

    empty(t) {
        for (const m of t.meshes) { t.group.remove(m); m.geometry.dispose(); }
        t.meshes = [];
    }

    stop(t) {
        if (!t.spinning) return;
        t.spinning = false;
        t.angle = 0;
        this.world.spinners = this.world.spinners.filter(o => o !== t);
        this.redraw(t.cells);
        t.cells = new Set();
        this.empty(t);
    }

    // The blocks are drawn again, with or without the ones that turn.
    redraw(cells) {
        for (const at of cells) {
            const [x, y, z] = at.split(',').map(Number);
            this.world.markDirty(x, y, z);
            for (const [dx, dy, dz] of AROUND) this.world.markDirty(x + dx, y + dy, z + dz);
        }
    }

    // Everything that is joined to the table, inside its circle. A ceiling high
    // above it does not turn, unless you build up to it.
    collect(t) {
        const cells = new Set(), queue = [...t.columns].map(c => { const [x, z] = c.split(',').map(Number); return [x, t.y + 1, z]; });
        t.top = t.y + 1;
        while (queue.length) {
            const [x, y, z] = queue.pop(), at = key(x, y, z);
            if (cells.has(at) || !t.holds(x, y, z)) continue;
            const id = this.world.get(x, y, z);
            if (id === AIR || BLOCKS[id].liquid) continue;
            cells.add(at);
            t.top = Math.max(t.top, y + 1);
            for (const [dx, dy, dz] of AROUND) queue.push([x + dx, y + dy, z + dz]);
        }
        return cells;
    }

    isHere(t) {
        const r = Math.ceil(t.radius);
        return [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]].every(([dx, dz]) => this.world.isLoaded(t.x + dx, t.z + dz));
    }

    update(dt) {
        for (const t of this.tables.values()) {
            const here = this.isHere(t);
            if (!here) {
                if (t.spinning) { this.stop(t); t.stale = true; }
                if (t.disc) t.disc.visible = false;
                continue;
            }
            if (!t.disc) this.makeDisc(t);
            t.disc.visible = true;
            const speed = BLOCKS[this.world.get(t.x, t.y, t.z)]?.machine?.speed || 0;
            if (!t.spinning && speed) {
                t.spinning = t.stale = true;
                this.world.spinners.push(t);
            }
            if (!t.spinning) { t.disc.rotation.y = 0; continue; }
            if (t.stale) this.refresh(t);
            const before = t.angle;
            t.angle += (speed || HOME) * dt;
            if (!speed && t.angle >= TURN) { this.turnAlong(t, TURN - before); this.stop(t); t.disc.rotation.y = 0; continue; }
            this.turnAlong(t, t.angle - before);
            t.angle %= TURN;
            t.group.rotation.y = t.disc.rotation.y = t.angle;
        }
    }

    // Everybody who stands on it.
    turnAlong(t, angle) {
        const c = Math.cos(angle), s = Math.sin(angle);
        const move = p => { const x = p.x - t.mx, z = p.z - t.mz; p.x = t.mx + x * c + z * s; p.z = t.mz - x * s + z * c; };
        const { player } = this;
        if (!player.flying && !player.seat?.ride && t.under(player.pos)) {
            move(player.pos);
            if (player.seat) move(player.seat.from);
            player.yawObject.rotation.y += angle;
            player.syncCamera();
        }
        for (const m of this.mobs.list) {
            if (m.roams || m.bubble || !t.under(m.pos)) continue;
            move(m.pos);
            m.mesh.rotation.y += angle;
            if (m.heading !== undefined) m.heading += angle;
        }
    }

    refresh(t) {
        t.stale = false;
        const old = t.cells;
        t.cells = this.collect(t);
        this.redraw(new Set([...old, ...t.cells]));
        if (!t.group) {
            t.group = new THREE.Group();
            t.group.position.set(t.mx, 0, t.mz);
            this.scene.add(t.group);
        }
        this.empty(t);
        // The same way of drawing as the world, but with only these blocks in it.
        const { world } = this, view = Object.create(world);
        view.spinners = [];
        view.get = (x, y, z) => t.cells.has(key(x, y, z)) || (y === t.y && t.hasColumn(x, z)) ? world.get(x, y, z) : AIR;
        view.getter = view.get;
        t.view = view;
        const chunks = new Map();
        for (const at of t.cells) {
            const [x, y, z] = at.split(',').map(Number), cx = chunkCoord(x), cz = chunkCoord(z), name = `${cx},${cz}`;
            if (!chunks.has(name)) chunks.set(name, new Chunk(cx, cz));
            chunks.get(name).set(x, y, z, world.get(x, y, z));
        }
        for (const chunk of chunks.values()) for (const sy of chunk.sections.keys()) {
            for (const mesh of buildSection(view, chunk, sy, world.textures, false)) {
                mesh.position.x -= t.mx;
                mesh.position.z -= t.mz;
                mesh.updateMatrix();
                t.group.add(mesh);
                t.meshes.push(mesh);
            }
        }
    }

    makeDisc(t) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#E4E9EF';
        ctx.fillRect(0, 0, 256, 256);
        // A ring, and marks so you can see it turn.
        for (const [r, width, color] of [[122, 12, '#F2C21A'], [84, 3, '#B9C2CE'], [44, 3, '#B9C2CE']]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath(); ctx.arc(128, 128, r, 0, TURN); ctx.stroke();
        }
        ctx.fillStyle = '#4A4F5C';
        for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.translate(128, 128);
            ctx.rotate(i / 12 * TURN);
            ctx.fillRect(-4, -113, 8, i % 3 ? 10 : 20);
            ctx.restore();
        }
        const top = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(canvas) });
        const side = new THREE.MeshLambertMaterial({ color: 0x5A606E });
        t.disc = new THREE.Mesh(new THREE.CylinderGeometry(t.radius, t.radius + 0.06, 0.995, 48), [side, top, side]);
        t.disc.position.set(t.mx, t.y + 0.5, t.mz);
        t.disc.castShadow = t.disc.receiveShadow = true;
        this.scene.add(t.disc);
    }
}
