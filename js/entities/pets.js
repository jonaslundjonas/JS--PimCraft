import { GRAVITY } from '../config.js';
import { boxHitsWorld } from '../world/physics.js';
import { Animal } from './animal.js';

const pick = list => list[Math.floor(Math.random() * list.length)];
const NEAR = 2.8, FAR = 4.5;            // it stops this close, and comes when you are further away
const LOST = 24;                        // too far to walk: it finds its own way to you
const DEEP = 5;                         // blocks of ground above you: that is a cave

// Loyal friends. They follow you on the ground, but not in the air, in water or
// in caves: there they sit down and wait until you are back.
class Pet extends Animal {
    constructor(world, x, y, z, { name, ...body }) {
        super(world, x, y, z, { food: { animal: name, name: null }, ...body });
        this.pet = true;
        this.kept = true;
        this.side = name === 'cat' ? 1 : -1;
        this.sit = 0;
        this.still = 0;
        this.lost = 0;
        this.running = false;
        this.following = true;
        this.stuckTimer = 1;
    }

    canFollow(player) {
        if (player.flying || player.swimming) return false;
        const { x, y, z } = player.pos;
        return this.world.terrain.height(Math.floor(x), Math.floor(z)) - y < DEEP;
    }

    think(dt, player) {
        this.panic = Math.max(0, this.panic - dt);
        this.following = this.canFollow(player);
        const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z;
        const distance = Math.hypot(dx, dz), high = Math.abs(player.pos.y - this.pos.y);

        this.stuckTimer -= dt;
        if (this.stuckTimer <= 0) {
            this.stuckTimer = 0.5;
            if (boxHitsWorld(this.world, this.pos.x, this.pos.y + 0.05, this.pos.z, this.half * 0.6, this.height * 0.6)) this.lost = 9;
        }
        if (this.following && (distance > LOST || (high > 6 && distance < 12 && player.onGround))) this.lost += dt;
        else if (distance < FAR + 2 && high < 4 && this.lost < 9) this.lost = 0;
        if (this.lost > 1.5 && this.rejoin(player)) return;

        let speed = 0, way = null;
        if (this.panic > 0) {
            way = this.dryWay(-dx, -dz, 1);                 // hurt by you: a few steps away, then it forgives you
            speed = 6;
        } else if (this.meal) {                             // food first, then you
            const fx = this.meal.pos.x - this.pos.x, fz = this.meal.pos.z - this.pos.z;
            this.lost = 0;
            this.still = 0;
            if (this.eating) this.heading = Math.atan2(fx, fz);
            else {
                way = this.dryWay(fx, fz, 0.3);
                speed = way ? 5 : 0;
            }
        } else if (this.following) {
            if (distance > FAR) this.running = true;
            if (distance < NEAR) this.running = false;
            if (this.running) {
                // Each keeps to its own side, so they do not walk through each other.
                const aside = Math.min(1, distance / 6) * this.side;
                way = this.dryWay(dx + dz / distance * aside, dz - dx / distance * aside, 1);
                speed = way ? Math.min(13.5, 2.5 + (distance - NEAR) * 1.8) : 0;
                if (!way) this.lost += dt * 0.5;
            } else if (distance < 0.9) {
                way = this.dryWay(-dx || 0.1, -dz, 1);      // makes room for your feet
                speed = 2.5;
            }
        }
        if (way && speed) {
            this.heading = Math.atan2(way[0], way[1]);
            this.velocity.x = way[0] * speed;
            this.velocity.z = way[1] * speed;
            if (this.blocked && this.onGround) { this.velocity.y = 9; this.lost += 0.25; }
            this.still = 0;
        } else {
            this.velocity.x = this.velocity.z = 0;
            if (!this.meal) this.still += dt;
            if (this.still > 0.4 && distance < 14) this.heading = Math.atan2(dx, dz);       // looks at you
            if (Math.random() < dt * 0.05) this.mobs.onVoice(this);
        }
        this.blocked = false;
        let turn = this.heading - this.mesh.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        this.mesh.rotation.y += turn * Math.min(1, dt * 9);
        this.stride += speed * dt * 3.4;
        this.moving = speed > 0;
        this.excited = this.following && distance < 7;
    }

    // Turns up right behind you. False when there is no room, or you are somewhere it does not go.
    rejoin(player) {
        if (!this.canFollow(player) || !player.onGround) return false;
        const spot = findSpot(this.world, player, this.half, this.height, this.side);
        if (!spot) return false;
        this.pos.set(...spot);
        this.velocity.set(0, 0, 0);
        this.lost = 0;
        this.mesh.visible = true;
        return true;
    }

    onHit() {
        this.panic = 1.2;
        this.mobs.onVoice(this);
    }

    // For both: legs, and sitting down with the front up.
    pose() {
        const down = this.still > 1.6 ? 1 : 0;
        this.sit += (down - this.sit) * 0.12;
        const swing = this.moving ? Math.sin(this.stride) * 0.8 : 0;
        this.legParts.forEach((leg, i) => {
            const front = i < 2;
            leg.rotation.x = (i === 0 || i === 3 ? swing : -swing) + this.sit * (front ? this.tilt : this.tilt - 1.1);
        });
        this.body.rotation.x = -this.tilt * this.sit;
        this.body.position.y = -this.sink * this.sit;
        this.dip = (this.dip || 0) + ((this.eating ? 0.3 + Math.sin(performance.now() / 60) * 0.03 : 0) - (this.dip || 0)) * 0.15;     // head down to eat
    }
}

// Free ground close to the player, behind him if possible.
export function findSpot(world, player, half, height, side = 1) {
    const { x, y, z } = player.pos, yaw = player.yawObject.rotation.y;
    for (const r of [2.2, 3, 1.5, 4]) {
        for (const turn of [0.5, -0.5, 1.2, -1.2, 2, -2, 3]) {
            const a = yaw + turn * side;                     // yaw points backwards
            const bx = Math.floor(x + Math.sin(a) * r), bz = Math.floor(z + Math.cos(a) * r);
            for (const up of [0, 1, -1, 2, -2]) {
                const by = Math.floor(y + 0.1) + up;
                if (!world.isLoaded(bx, bz) || !world.isSolid(bx, by - 1, bz) || world.liquidAt(bx + 0.5, by + 0.1, bz + 0.5)) continue;
                if (!boxHitsWorld(world, bx + 0.5, by + 0.01, bz + 0.5, half, height)) return [bx + 0.5, by + 0.01, bz + 0.5];
            }
        }
    }
    return null;
}

export class Dachshund extends Pet {
    constructor(world, x, y, z) {
        super(world, x, y, z, { name: 'dachshund', height: 0.62, hitWidth: 0.75, half: 0.24, mass: 0.8 });
        this.mouth = 0.95;
        const [coat, tan] = pick([[0x8A4B22, 0xB87440], [0x2A211D, 0xB06A32], [0x6E3A1C, 0xA9622F]]);
        const fur = this.lambert(coat), light = this.lambert(tan), black = this.basic(0x111111), shine = this.basic(0xffffff), red = this.lambert(0xD22B2B), gold = this.lambert(0xF2B90F);
        this.tilt = 0.34;
        this.sink = 0.03;
        this.part(fur, [0.3, 0.27, 1.06], [0, 0.31, -0.08]);        // as long as a dachshund should be
        this.part(light, [0.24, 0.05, 0.9], [0, 0.18, -0.06]);
        this.part(fur, [0.22, 0.26, 0.2], [0, 0.45, 0.44]);
        this.part(red, [0.25, 0.06, 0.22], [0, 0.45, 0.44]);
        this.part(gold, [0.06, 0.07, 0.03], [0, 0.4, 0.565]);
        this.headPart(fur, [0.26, 0.24, 0.26], [0, 0.64, 0.56]);
        this.headPart(light, [0.15, 0.13, 0.26], [0, 0.59, 0.8]);
        this.headPart(black, [0.08, 0.07, 0.05], [0, 0.64, 0.94]);
        for (const side of [1, -1]) {
            this.headPart(fur, [0.06, 0.26, 0.17], [0.155 * side, 0.58, 0.52], 0.12 * side);
            this.headPart(light, [0.06, 0.04, 0.02], [0.075 * side, 0.74, 0.69]);
            this.blinkers.push(this.headPart(black, [0.06, 0.07, 0.02], [0.08 * side, 0.68, 0.695]));
            this.headPart(shine, [0.02, 0.025, 0.01], [0.07 * side, 0.7, 0.708]);
        }
        this.tongue = this.headPart(this.lambert(0xFF7A90), [0.07, 0.02, 0.12], [0, 0.525, 0.9]);
        this.addLegs({ material: light, size: [0.1, 0.19, 0.11], x: 0.11, z: 0.34, top: 0.19 });
        this.tail = new THREE.Group();
        this.tail.position.set(0, 0.4, -0.6);
        this.tail.add(this.part(fur, [0.06, 0.06, 0.34], [0, 0.06, -0.14]));
        this.tail.rotation.x = 0.5;
        this.body.add(this.tail);
    }

    pose() {
        super.pose();
        const t = performance.now() / 1000;
        this.tail.rotation.y = Math.sin(t * (this.excited ? 17 : 5)) * (this.excited ? 0.75 : 0.25);
        this.tongue.visible = this.excited || this.moving;
        const nod = this.moving ? Math.sin(this.stride * 2) * 0.015 : 0;
        for (const h of this.headParts) h.mesh.position.y = h.y + nod - this.dip;
    }
}

export class Cat extends Pet {
    constructor(world, x, y, z) {
        super(world, x, y, z, { name: 'cat', height: 0.75, hitWidth: 0.65, half: 0.22, mass: 0.7 });
        const [coat, stripe, chest] = pick([[0xE8933A, 0xC46A1E, 0xFFF1DC], [0x8C8F98, 0x5F626C, 0xF4F4F4], [0x2A2A30, 0x1C1C22, 0xF4F4F4], [0xF2EDE4, 0xD9B48A, 0xFFFFFF]]);
        const fur = this.lambert(coat), dark = this.lambert(stripe), white = this.lambert(chest), black = this.basic(0x111111), green = this.basic(0x8FE04A), pink = this.lambert(0xFF9DB0), blue = this.lambert(0x2F7FE0);
        this.tilt = 0.55;
        this.sink = 0.05;
        this.part(fur, [0.26, 0.26, 0.6], [0, 0.42, -0.05]);
        for (const z of [-0.25, -0.08, 0.09]) this.part(dark, [0.27, 0.14, 0.06], [0, 0.49, z]);
        this.part(white, [0.2, 0.18, 0.06], [0, 0.4, 0.26]);
        this.part(blue, [0.24, 0.05, 0.14], [0, 0.54, 0.24]);
        this.headPart(fur, [0.34, 0.29, 0.28], [0, 0.69, 0.34]);
        this.headPart(white, [0.18, 0.11, 0.06], [0, 0.61, 0.49]);
        this.headPart(pink, [0.05, 0.035, 0.02], [0, 0.66, 0.525]);
        for (const z of [0.28, 0.38]) this.headPart(dark, [0.12, 0.03, 0.05], [0, 0.84, z]);
        for (const side of [1, -1]) {
            this.headPart(fur, [0.1, 0.13, 0.06], [0.11 * side, 0.88, 0.34]);
            this.headPart(pink, [0.05, 0.07, 0.02], [0.11 * side, 0.87, 0.375]);
            this.blinkers.push(this.headPart(green, [0.08, 0.08, 0.02], [0.095 * side, 0.73, 0.482]), this.headPart(black, [0.025, 0.07, 0.02], [0.095 * side, 0.73, 0.49]));
            this.headPart(white, [0.16, 0.01, 0.01], [0.16 * side, 0.63, 0.51], 0.12 * side);
        }
        this.addLegs({ material: fur, size: [0.09, 0.3, 0.1], x: 0.085, z: 0.2, top: 0.3 });
        this.tail = new THREE.Group();
        this.tail.position.set(0, 0.5, -0.34);
        this.tail.add(this.part(fur, [0.07, 0.34, 0.07], [0, 0.15, -0.03]), this.part(dark, [0.07, 0.16, 0.07], [0, 0.38, -0.01]));
        this.body.add(this.tail);
    }

    pose() {
        super.pose();
        const t = performance.now() / 1000;
        this.tail.rotation.z = Math.sin(t * 1.7) * 0.35;
        this.tail.rotation.x = this.moving ? -0.9 : -0.25 + Math.sin(t * 1.1) * 0.15;
        for (const h of this.headParts) h.mesh.position.y = h.y - this.dip;
    }

    // Always lands on its feet.
    think(dt, player) {
        super.think(dt, player);
        if (!this.onGround && this.velocity.y < -7) this.velocity.y = -7 + GRAVITY * dt;
    }
}
