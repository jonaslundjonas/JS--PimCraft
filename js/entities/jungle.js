import { GRAVITY } from '../config.js';
import { AIR, BLOCKS } from '../world/blocks.js';
import { Animal } from './animal.js';

const pick = list => list[Math.floor(Math.random() * list.length)];

// Sits down to eat bamboo, and sometimes rolls head over heels for fun.
export class Panda extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'panda', name: null }, height: 1.2, hitWidth: 1.2, half: 0.42, mass: 1.7, speed: 0.95 });
        const white = this.lambert(0xF6F3EC), dark = this.lambert(0x26242A), black = this.basic(0x0A0A0A), shine = this.basic(0xffffff), bamboo = this.lambert(0x6DBB3A), leaf = this.lambert(0x3F8F2E);
        this.part(white, [0.78, 0.68, 0.72], [0, 0.72, -0.24]);
        this.part(dark, [0.8, 0.7, 0.34], [0, 0.72, 0.22]);
        this.part(white, [0.18, 0.16, 0.1], [0, 0.82, -0.64]);
        this.headPart(white, [0.62, 0.54, 0.48], [0, 1.02, 0.58]);
        this.headPart(white, [0.3, 0.2, 0.1], [0, 0.89, 0.86]);
        this.headPart(black, [0.12, 0.07, 0.04], [0, 0.95, 0.915]);
        this.headPart(black, [0.12, 0.02, 0.02], [0, 0.85, 0.912]);
        for (const side of [1, -1]) {
            this.headPart(dark, [0.2, 0.18, 0.1], [0.25 * side, 1.33, 0.54]);
            this.headPart(dark, [0.17, 0.18, 0.03], [0.17 * side, 1.05, 0.82], -0.35 * side);
            this.blinkers.push(this.headPart(black, [0.07, 0.09, 0.02], [0.155 * side, 1.07, 0.842]));
            this.headPart(shine, [0.025, 0.03, 0.01], [0.14 * side, 1.095, 0.856]);
        }
        this.addLegs({ material: dark, size: [0.24, 0.44, 0.26], x: 0.25, z: 0.32, top: 0.44 });
        this.snack = [this.part(bamboo, [0.06, 0.5, 0.06], [0.05, 0.78, 0.95], 0.7), this.part(leaf, [0.16, 0.05, 0.06], [-0.14, 0.95, 0.95]), this.part(leaf, [0.12, 0.05, 0.06], [-0.1, 0.86, 0.97], 0.5)];
        this.sit = 0;
        this.roll = 0;
    }

    think(dt) {
        const plan = this.planTimer;
        super.think(dt);
        const fresh = this.planTimer > plan;
        if (fresh && this.plan === 'graze') this.planTimer = 5 + Math.random() * 6;     // a long lunch
        if (fresh && this.plan === 'walk' && this.panic <= 0 && Math.random() < 0.3) this.roll = 1;
        if (this.roll > 0) this.roll = Math.max(0, this.roll - dt / 1.1);
    }

    pose() {
        const eating = this.plan === 'graze' && this.onGround;
        this.sit += ((eating ? 1 : 0) - this.sit) * 0.09;
        const t = performance.now() / 1000;
        const swing = this.moving && !this.roll ? Math.sin(this.stride) * 0.5 : 0;
        this.legParts.forEach((leg, i) => {
            const front = i < 2;
            // Sitting: the back legs point forward and the front ones hold the bamboo.
            leg.rotation.x = (i === 0 || i === 3 ? swing : -swing) - this.sit * (front ? 0.95 + Math.sin(t * 5) * 0.12 : 0.85);
        });
        for (const part of this.snack) part.visible = this.sit > 0.6;
        this.nod = 0;
        const chew = this.sit * Math.sin(t * 9) * 0.02;
        for (const h of this.headParts) h.mesh.position.y = h.y + chew;
        // Turns around the middle of the body, so a roll stays on the ground.
        const angle = this.roll > 0 ? (1 - this.roll) * Math.PI * 2 : -this.sit * 0.5;
        const middle = this.roll > 0 ? 0.68 : 0.42;
        this.body.rotation.x = angle;
        this.body.position.y = middle * (1 - Math.cos(angle)) - this.sit * 0.2;
        this.body.position.z = -middle * Math.sin(angle);
    }
}

const CLIMBABLE = block => block.log || block.leafy;

// Quick and playful. Climbs trees, hangs there for a while and jumps down again.
export class Monkey extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'monkey', name: 'banana' }, height: 0.95, hitWidth: 0.8, half: 0.26, mass: 0.8, speed: 2.1 });
        const fur = this.lambert(pick([0x7A4E2D, 0x5E3B24, 0x9A6A3C])), face = this.lambert(0xE8BE92), black = this.basic(0x111111), shine = this.basic(0xffffff);
        this.part(fur, [0.34, 0.42, 0.28], [0, 0.5, 0]);
        this.part(face, [0.22, 0.28, 0.03], [0, 0.48, 0.145]);
        this.headPart(fur, [0.42, 0.38, 0.34], [0, 0.87, 0.04]);
        this.headPart(face, [0.32, 0.18, 0.04], [0, 0.92, 0.215]);
        this.headPart(face, [0.26, 0.16, 0.1], [0, 0.78, 0.235]);
        this.headPart(black, [0.14, 0.02, 0.02], [0, 0.75, 0.29]);
        this.headPart(fur, [0.16, 0.08, 0.14], [0, 1.08, 0.04]);
        for (const side of [1, -1]) {
            this.headPart(face, [0.09, 0.17, 0.1], [0.25 * side, 0.88, 0.04]);
            this.blinkers.push(this.headPart(black, [0.06, 0.08, 0.02], [0.08 * side, 0.92, 0.24]));
            this.headPart(shine, [0.02, 0.025, 0.01], [0.07 * side, 0.94, 0.253]);
        }
        this.arms = [1, -1].map(side => {
            const joint = new THREE.Group();
            joint.position.set(0.21 * side, 0.67, 0);
            joint.add(this.part(fur, [0.1, 0.42, 0.11], [0, -0.2, 0]), this.part(face, [0.11, 0.09, 0.12], [0, -0.43, 0]));
            this.body.add(joint);
            return joint;
        });
        this.addLegs({ material: fur, size: [0.12, 0.3, 0.13], x: 0.1, z: 0, top: 0.3 });
        // Four legs were made; a monkey needs two.
        this.legParts.splice(2).forEach(leg => this.body.remove(leg));
        this.tail = new THREE.Group();
        this.tail.position.set(0, 0.34, -0.13);
        this.tail.add(this.part(fur, [0.06, 0.06, 0.3], [0, 0, -0.14]), this.part(fur, [0.06, 0.34, 0.06], [0, 0.15, -0.28]), this.part(fur, [0.06, 0.06, 0.14], [0, 0.31, -0.23]));
        this.body.add(this.tail);
        this.climbing = 0;                      // seconds left on the trunk
        this.rest = 3 + Math.random() * 8;      // before it feels like climbing again
        this.high = 0;
    }

    // Not afraid of heights: it jumps down from trees.
    badAhead(dx, dz, distance) { return super.badAhead(dx, dz, distance, 9); }

    // The trunk or leaves right in front of it.
    treeAhead(up) {
        const reach = this.half + 0.25;
        const id = this.world.get(Math.floor(this.pos.x + Math.sin(this.heading) * reach), Math.floor(this.pos.y + up), Math.floor(this.pos.z + Math.cos(this.heading) * reach));
        return id !== AIR && CLIMBABLE(BLOCKS[id]);
    }

    think(dt) {
        this.rest -= dt;
        if (this.meal) {                        // food is better than climbing
            this.climbing = 0;
            this.giveUp(4);
        }
        if (this.climbing > 0) { this.climb(dt); return; }
        const hurry = this.panic > 0;
        // Walks straight to a tree it can see when it feels like it.
        if (this.rest <= 0 && this.onGround && !this.goal) this.goal = this.nearestTree();
        if (this.goal) {
            this.heading = Math.atan2(this.goal[0] - this.pos.x, this.goal[1] - this.pos.z);
            this.plan = 'walk';
            this.planTimer = 1;
            this.goalTime = (this.goalTime || 0) + dt;
            if (this.goalTime > 8) this.giveUp(6);
        }
        if (this.blocked && (this.goal || hurry) && this.treeAhead(0.5) && this.treeAhead(1.5)) {
            this.climbing = 5 + Math.random() * 6;
            this.velocity.set(0, 0, 0);
            this.giveUp(12);
            this.mobs.onVoice(this);
            return;
        }
        super.think(dt);
        // A little skip now and then.
        if (this.moving && this.onGround && Math.random() < dt * (hurry ? 1.5 : 0.35)) this.velocity.y = 6;
    }

    giveUp(rest) {
        this.goal = null;
        this.goalTime = 0;
        this.rest = rest + Math.random() * 12;
    }

    nearestTree() {
        const x0 = Math.floor(this.pos.x), y = Math.floor(this.pos.y + 0.5), z0 = Math.floor(this.pos.z);
        let best = null, least = Infinity;
        for (let x = x0 - 7; x <= x0 + 7; x++) for (let z = z0 - 7; z <= z0 + 7; z++) {
            const distance = Math.hypot(x - x0, z - z0);
            if (distance >= least) continue;
            const low = this.world.get(x, y, z), high = this.world.get(x, y + 2, z);
            if (low === AIR || high === AIR || !BLOCKS[low].log || !BLOCKS[high].log) continue;
            least = distance;
            best = [x + 0.5, z + 0.5];
        }
        if (!best) this.rest = 5;
        return best;
    }

    climb(dt) {
        this.climbing -= dt;
        const top = !this.treeAhead(0.1);
        if (this.climbing <= 0 || top) {
            // Over the edge at the top, or it lets go and drops.
            this.climbing = 0;
            const push = top ? 2.5 : -2.5;
            this.velocity.set(Math.sin(this.heading) * push, top ? 5 : 1, Math.cos(this.heading) * push);
            return;
        }
        const going = this.climbing > 3;
        this.moving = going;
        this.stride += going ? dt * 9 : 0;
        this.velocity.x = Math.sin(this.heading) * 0.6;
        this.velocity.z = Math.cos(this.heading) * 0.6;
        this.velocity.y = GRAVITY * dt + (going ? 2.4 : 0);      // gravity is taken off again after this
        this.mesh.rotation.y = this.heading;
    }

    pose() {
        super.pose();
        const t = performance.now() / 1000;
        const swing = this.moving ? Math.sin(this.stride) : 0;
        const hold = this.climbing > 0;
        this.arms.forEach((arm, i) => {
            const side = i ? -1 : 1;
            arm.rotation.x = hold ? -2.3 + swing * side * 0.5 : this.panic > 0 ? -2.8 + Math.sin(t * 16) * 0.3 : -swing * side * 0.7 - (this.plan === 'graze' ? 1.9 + Math.sin(t * 8) * 0.25 : 0);
            arm.rotation.z = this.plan === 'graze' && !hold ? -0.35 * side : 0.08 * side;
        });
        this.legParts.forEach((leg, i) => { leg.rotation.x = hold ? -0.7 : swing * (i ? -1 : 1) * 0.7; });
        this.tail.rotation.z = Math.sin(t * 2.4) * 0.35;
        this.nod = 0;
        for (const h of this.headParts) { h.mesh.position.y = h.y; h.mesh.position.z = h.z; }
    }
}
