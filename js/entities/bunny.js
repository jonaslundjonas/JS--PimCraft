import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.bunny;
const SPEED = 3;
const ANGRY_SPEED = 5.5;
const ANGRY_RANGE = 12;

// The rabbit shape, shared by every kind of bunny.
export function buildBunny(mob, { fur, inner, eyes }) {
    const furMaterial = mob.lambert(fur);
    const innerMaterial = mob.lambert(inner);
    const eyeMaterial = mob.basic(eyes);
    const shine = mob.basic(0xffffff);
    mob.part(furMaterial, [0.5, 0.36, 0.6], [0, 0.26, -0.04]);          // body
    mob.part(furMaterial, [0.42, 0.3, 0.3], [0, 0.24, -0.26]);          // round behind
    mob.part(furMaterial, [0.16, 0.16, 0.14], [0, 0.34, -0.42]);        // tail
    mob.part(furMaterial, [0.38, 0.34, 0.34], [0, 0.54, 0.3]);          // head
    mob.part(furMaterial, [0.22, 0.14, 0.08], [0, 0.46, 0.49]);         // muzzle
    mob.part(innerMaterial, [0.07, 0.05, 0.03], [0, 0.52, 0.535]);      // nose
    mob.part(shine, [0.06, 0.045, 0.02], [0, 0.445, 0.53]);             // teeth
    const ears = [], feet = [];
    for (const side of [1, -1]) {
        ears.push(mob.part(furMaterial, [0.1, 0.42, 0.08], [0.1 * side, 0.88, 0.24], -0.1 * side));
        ears.push(mob.part(innerMaterial, [0.05, 0.32, 0.03], [0.1 * side, 0.88, 0.285], -0.1 * side));
        mob.blinkers.push(mob.part(eyeMaterial, [0.08, 0.1, 0.03], [0.12 * side, 0.6, 0.47]));
        mob.blinkers.push(mob.part(shine, [0.03, 0.03, 0.02], [0.105 * side, 0.625, 0.485]));
        mob.part(innerMaterial, [0.07, 0.04, 0.02], [0.155 * side, 0.51, 0.468]);
        feet.push(mob.part(furMaterial, [0.14, 0.1, 0.3], [0.17 * side, 0.05, -0.14]));
        feet.push(mob.part(furMaterial, [0.1, 0.16, 0.12], [0.14 * side, 0.08, 0.2]));
    }
    // Ears trail behind and feet kick out during a hop.
    mob.pose = () => {
        const speed = mob.onGround ? 0 : Math.max(-8, Math.min(8, mob.velocity.y));
        for (const ear of ears) ear.rotation.x = -0.12 - speed * 0.07;
        for (const foot of feet) foot.rotation.x = speed * 0.09;
    };
}

// Hops around, gathers at glowstone, and attacks when you come close.
export class Bunny extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 1, hitWidth: 0.8 });
        this.angry = false;
        buildBunny(this, { fur: 0xffffff, inner: 0xffb6c1, eyes: 0xff0000 });
    }

    think(dt, player) {
        this.lookForGlow(dt, 20);
        this.angry = this.distanceTo(player.pos) < ANGRY_RANGE;
        if (this.angry) this.face(player.pos.x - this.pos.x, player.pos.z - this.pos.z);

        if (this.onGround && this.jumpTimer <= 0) {
            this.jumpTimer = this.angry ? 0.5 : 2 + Math.random();
            if (this.angry) this.hopTowards(player.pos, ANGRY_SPEED, 8);
            else if (!this.glow) this.hopRandom(SPEED, 8);
            else if (this.flatDistanceTo(this.glow) > 1.5) this.hopTowards(this.glow, SPEED, 8);
            else this.hop(0, 0, 0, 8);
        }

        this.touch(player, STATS.damage);
    }
}
