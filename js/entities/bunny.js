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
    mob.part(furMaterial, [0.5, 0.4, 0.6], [0, 0.2, 0]);
    mob.part(furMaterial, [0.35, 0.35, 0.35], [0, 0.5, 0.3]);
    for (const side of [1, -1]) {
        mob.part(furMaterial, [0.08, 0.4, 0.1], [0.1 * side, 0.8, 0.3]);
        mob.part(innerMaterial, [0.04, 0.3, 0.05], [0.1 * side, 0.8, 0.33]);
        mob.part(eyeMaterial, [0.08, 0.08, 0.01], [0.08 * side, 0.55, 0.48]);
    }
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
