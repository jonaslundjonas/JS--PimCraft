import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.dragon;
const FLAMES = 24;                      // how fast fire travels, blocks per second
const SIZE = 1.65;                      // about 25 blocks from wing to wing
const rnd = n => (Math.random() - 0.5) * 2 * n;

// Flies around its home somewhere in the world, and comes for you when you get
// close. Its scales stop everything except the arrows of a crossbow.
export class Dragon extends Mob {
    constructor(world, home) {
        super(world, home.x, home.y, home.z, { health: STATS.health, height: 2.6 * SIZE, hitWidth: 3.4 * SIZE, half: 1.6 * SIZE, mass: 50 });
        this.home = home;
        this.roams = true;                      // never disappears, wherever you are
        this.armored = true;
        this.particleColor = 0xB0182A;
        this.state = 'roam';
        this.stateTime = 0;
        this.goal = new THREE.Vector3().copy(home);
        this.velocity.set(10, 0, 0);
        this.aim = new THREE.Vector3(0, 0, 1);  // where the fire goes; follows you a little late
        this.beat = 0;
        this.bank = 0;
        this.fire = 0;
        this.burning = 0;               // seconds this burst of fire lasts
        this.angry = 0;
        this.roarTimer = 12;
        this.around = Math.random() * 6;
        this.mesh.rotation.order = 'YXZ';
        this.build();
        this.mesh.scale.setScalar(SIZE);
        for (const m of this.materials) m.fog = false;      // a dark shape you can see from far away
    }

    get hunting() { return this.state !== 'roam'; }

    build() {
        const red = this.lambert(0xA81C2C), dark = this.lambert(0x5E0F1C), belly = this.lambert(0xE0B068), skin = this.lambert(0xC9402E), bone = this.lambert(0xF1E4C6), eye = this.basic(0xFFE23A), black = this.basic(0x111111);
        const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
        const on = (parent, material, size, at, turn = 0) => { const p = this.part(material, size, at, turn); parent.add(p); return p; };
        const { body } = this;
        on(body, red, [1.9, 1.7, 3.6], [0, 1.3, 0]);
        on(body, red, [1.6, 1.5, 1], [0, 1.35, 2]);
        on(body, belly, [1.3, 0.3, 3.9], [0, 0.42, 0.3]);
        for (const z of [-1.4, -0.5, 0.4, 1.3, 2.1]) on(body, dark, [0.22, 0.6, 0.45], [0, 2.35, z]);

        // Neck and tail are chains: each piece turns on the one before it.
        this.neck = [];
        let link = joint(body, 0, 1.7, 2.3);
        for (let i = 0; i < 4; i++) {
            const size = 1.05 - i * 0.1;
            on(link, red, [size, size, 0.95], [0, 0, 0.4]);
            on(link, belly, [size * 0.7, 0.14, 0.9], [0, -size / 2, 0.4]);
            on(link, dark, [0.16, 0.38, 0.32], [0, size / 2 + 0.12, 0.35]);
            this.neck.push(link);
            link = joint(link, 0, 0, 0.8);
        }
        this.head = link;
        on(link, red, [1.05, 0.8, 1.05], [0, 0.1, 0.45]);
        on(link, red, [0.75, 0.4, 1], [0, 0.1, 1.4]);
        on(link, dark, [0.2, 0.16, 0.2], [0.22, 0.34, 1.75]);
        on(link, dark, [0.2, 0.16, 0.2], [-0.22, 0.34, 1.75]);
        this.jaw = joint(link, 0, -0.18, 0.7);
        on(this.jaw, skin, [0.68, 0.2, 1.15], [0, -0.08, 0.55]);
        for (const side of [1, -1]) {
            on(link, eye, [0.06, 0.2, 0.28], [0.53 * side, 0.26, 0.6]);
            on(link, black, [0.07, 0.2, 0.08], [0.535 * side, 0.26, 0.64]);
            on(link, dark, [0.24, 0.12, 0.5], [0.44 * side, 0.45, 0.6]);
            on(link, bone, [0.16, 0.16, 0.8], [0.35 * side, 0.6, -0.2]).rotation.x = 0.5;
            for (const z of [1, 1.35, 1.7]) on(link, bone, [0.07, 0.16, 0.07], [0.3 * side, -0.14, z]);
        }
        this.tail = [];
        link = joint(body, 0, 1.4, -1.7);
        for (let i = 0; i < 7; i++) {
            const size = 1.1 - i * 0.13;
            on(link, red, [size, size * 0.9, 1.05], [0, 0, -0.45]);
            on(link, dark, [0.15, 0.34, 0.34], [0, size / 2 + 0.08, -0.45]);
            this.tail.push(link);
            link = joint(link, 0, 0, -0.92);
        }
        on(link, dark, [1, 0.12, 0.7], [0, 0, -0.2]);
        on(link, dark, [0.5, 0.12, 0.5], [0, 0, -0.7]);

        this.wings = [1, -1].map(side => {
            const inner = joint(body, 0.85 * side, 2, 0.9);
            on(inner, dark, [3.4, 0.26, 0.3], [1.7 * side, 0, 0]);
            on(inner, skin, [3.3, 0.06, 2.6], [1.7 * side, -0.05, -1.35]);
            on(inner, dark, [0.14, 0.12, 2.6], [1.7 * side, 0, -1.35]);
            const outer = joint(inner, 3.4 * side, 0, 0);
            on(outer, dark, [3.4, 0.2, 0.24], [1.7 * side, 0, -0.1]);
            on(outer, skin, [2.2, 0.05, 2.3], [1.1 * side, -0.05, -1.25]);
            on(outer, skin, [1.2, 0.05, 1.3], [2.75 * side, -0.05, -0.75]);
            on(outer, dark, [0.12, 0.1, 2.3], [2.2 * side, 0, -1.25]);
            on(outer, bone, [0.2, 0.2, 0.5], [3.3 * side, 0, 0.2]);
            return { inner, outer, side };
        });
        for (const [x, z] of [[0.75, 1.2], [-0.75, 1.2], [0.75, -1.2], [-0.75, -1.2]]) {
            on(body, red, [0.5, 0.9, 0.7], [x, 0.3, z]);
            on(body, dark, [0.5, 0.25, 0.8], [x, -0.2, z - 0.15]);
            for (const c of [-0.16, 0, 0.16]) on(body, bone, [0.09, 0.12, 0.25], [x + c, -0.28, z + 0.3]);
        }
    }

    mouth() {
        this.head.updateWorldMatrix(true, false);
        return this.head.localToWorld(new THREE.Vector3(0, -0.1, 2));
    }

    // The body and the head can be hit.
    hitBoxes() {
        const around = (p, w, h) => new THREE.Box3(new THREE.Vector3(p.x - w, p.y - h, p.z - w), new THREE.Vector3(p.x + w, p.y + h, p.z + w));
        const head = this.head.getWorldPosition(new THREE.Vector3());
        return [around(new THREE.Vector3(this.pos.x, this.pos.y + 1.3 * SIZE, this.pos.z), 2 * SIZE, 1.6 * SIZE), around(head, 1.1 * SIZE, 0.9 * SIZE)];
    }

    ground(x, z) {
        const bx = Math.floor(x), bz = Math.floor(z);
        return this.world.isLoaded(bx, bz) ? this.world.topOf(bx, bz) : this.world.terrain.surface(bx, bz) + 1;
    }

    go(state) { this.state = state; this.stateTime = 0; }

    update(dt, player) {
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
            if (this.flashTimer <= 0) this.setFlash(0x000000);
        }
        this.stateTime += dt;
        this.angry = Math.max(0, this.angry - dt);
        this.roarTimer -= dt;
        this.decide(player);
        const speed = this.steer(dt);
        this.breathe(dt, player);
        this.pose(dt, speed);
        if (this.roarTimer <= 0) {
            this.roarTimer = this.hunting ? 11 + Math.random() * 6 : 45 + Math.random() * 20;
            this.mobs.onRoar(this);
        }
    }

    decide(player) {
        const { pos, goal } = this, p = player.pos;
        const far = this.flatDistanceTo(p);
        const ready = this.mobs.age > STATS.after * this.mobs.level.wait;
        if (this.state === 'roam') {
            if (pos.distanceTo(goal) < 12 || this.stateTime > 14) {
                this.stateTime = 0;
                const a = Math.random() * Math.PI * 2, r = 15 + Math.random() * 35;
                goal.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r);
                goal.y = this.ground(goal.x, goal.z) + 20 + Math.random() * 14;
            }
            if (ready && (far < STATS.sees || this.angry > 0)) { this.go('circle'); this.roarTimer = 0; }
            return;
        }
        if (far > STATS.loses && this.angry <= 0) { this.go('roam'); goal.copy(this.home); return; }
        if (this.state === 'circle') {
            const a = Math.atan2(pos.z - p.z, pos.x - p.x) + 0.7;
            goal.set(p.x + Math.cos(a) * 24, p.y + 15, p.z + Math.sin(a) * 24);
            if (this.stateTime > 2 && !this.spat && far < 45) { this.spat = true; this.spit(player); }
            if (this.stateTime > 6.5) { this.go('swoop'); this.spat = false; this.fuel = 1.7; }
        } else if (this.state === 'swoop') {
            goal.set(p.x, p.y + 6, p.z);
            if (far < 8 || this.stateTime > 5) {
                this.go('climb');
                goal.set(pos.x + this.velocity.x * 2.5, p.y + 20, pos.z + this.velocity.z * 2.5);
            }
        } else if (this.stateTime > 2.6) this.go('circle');
    }

    // Turns like something heavy: never on the spot.
    steer(dt) {
        const { pos, velocity } = this;
        const speed = this.state === 'swoop' ? 17 : this.state === 'roam' ? 10 : 14;
        const now = velocity.clone().normalize(), want = this.goal.clone().sub(pos).normalize();
        const before = Math.atan2(now.x, now.z);
        now.lerp(want, Math.min(1, dt * (this.state === 'swoop' ? 2.2 : 1.3))).normalize();
        let turn = Math.atan2(now.x, now.z) - before;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        this.bank += (Math.max(-0.7, Math.min(0.7, -turn / dt * 0.55)) - this.bank) * Math.min(1, dt * 3);
        velocity.copy(now).multiplyScalar(speed);
        pos.addScaledVector(velocity, dt);
        // Over hills and treetops, never through them.
        const low = Math.max(this.ground(pos.x, pos.z), this.ground(pos.x + now.x * 9, pos.z + now.z * 9)) + 3.5;
        if (pos.y < low) pos.y += Math.min(low - pos.y, dt * 22);
        return speed;
    }

    spit(player) {
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                if (this.health <= 0 || !this.mesh.parent) return;
                const from = this.mouth();
                const to = player.eye.sub(from).add(new THREE.Vector3(rnd(2), rnd(1), rnd(2)));
                this.mobs.projectiles.fire('fireball', from, to, 20, { owner: 'mob', damage: STATS.ball });
            }, i * 260);
        }
    }

    // A burst of flames. Standing close is deadly; a wall or a quick step aside saves you.
    breathe(dt, player) {
        const from = this.mouth();
        const to = player.eye.sub(from);
        const distance = to.length();
        to.normalize();
        this.aim.lerp(to, Math.min(1, dt * 1.7)).normalize();
        const burning = this.state === 'swoop' && distance < STATS.reach && this.fuel > 0;
        if (burning && this.fire <= 0) { this.mobs.onSound('flame', this.pos); this.aim.copy(to); }
        this.burning = burning ? this.burning + dt : 0;
        this.fire = burning ? 1 : Math.max(0, this.fire - dt * 4);
        if (!burning) return;
        this.fuel -= dt;
        for (let i = 0; i < 22; i++) {
            const s = 21 + Math.random() * 9;
            this.mobs.sparks.add(from.x, from.y, from.z, this.aim.x * s + rnd(2.6), this.aim.y * s + rnd(2.6), this.aim.z * s + rnd(2.6),
                null, 0.45 + Math.random() * 0.4, { size: 0.1 + Math.random() * 0.2, drag: 0.8, gravity: -3, flame: true });
        }
        if (this.burning < distance / FLAMES || this.aim.angleTo(to) > 0.2 || this.world.raycast(from, to, distance)) return;
        // Water keeps the fire away from you.
        if (player.underwater) {
            this.hiss = (this.hiss || 0) - dt;
            if (this.hiss <= 0) { this.hiss = 0.5; this.mobs.onSound('sizzle', player.eye); }
            return;
        }
        player.damage(distance < STATS.close ? STATS.fry : STATS.burn, this.pos);
    }

    pose(dt, speed) {
        const { velocity } = this;
        this.mesh.rotation.y = Math.atan2(velocity.x, velocity.z);
        this.mesh.rotation.x = -Math.asin(Math.max(-1, Math.min(1, velocity.y / speed))) * 0.8;
        this.mesh.rotation.z = this.bank;
        // Flaps when it climbs, glides when it dives.
        const effort = this.state === 'swoop' ? 0.35 : 0.6 + Math.max(0, velocity.y / speed) * 0.6;
        const before = Math.sin(this.beat);
        this.beat += dt * (2.6 + effort * 2.6);
        const flap = Math.sin(this.beat);
        if (before < 0 && flap >= 0) this.mobs.onSound('flap', this.pos);
        for (const { inner, outer, side } of this.wings) {
            inner.rotation.z = side * (0.12 + flap * 0.62 * effort);
            outer.rotation.z = side * (-0.1 + Math.sin(this.beat - 0.9) * 0.6 * effort);
        }
        this.neck.forEach((n, i) => {
            n.rotation.x = (i < 2 ? -0.28 : 0.24) + Math.sin(this.beat * 0.5 - i * 0.5) * 0.05;
            n.rotation.y = this.bank * -0.18;
        });
        this.jaw.rotation.x = this.fire * 0.55 + (this.hunting ? 0.08 : 0);
        this.tail.forEach((t, i) => {
            t.rotation.y = Math.sin(this.beat * 0.45 - i * 0.55) * 0.16 + this.bank * 0.1;
            t.rotation.x = Math.sin(this.beat * 0.5 - i * 0.4) * 0.06 + (i < 2 ? 0.05 : 0);
        });
    }

    // An arrow shot from close by goes in much deeper.
    arrowDamage(distance) {
        const { weak, strong, near, far } = STATS.arrow;
        const close = 1 - Math.max(0, Math.min(1, (distance - near) / (far - near)));
        return weak + (strong - weak) * close * close;
    }

    takeHit(damage) {
        this.health -= damage;
        this.flashTimer = 0.12;
        this.setFlash(0x882200);
        this.angry = 30;
        this.mobs.onSound('growl', this.pos);
    }
}
