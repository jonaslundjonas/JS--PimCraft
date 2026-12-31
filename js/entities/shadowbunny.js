import { MOBS } from '../config.js';
import { Mob } from './mob.js';
import { buildBunny } from './bunny.js';

const STATS = MOBS.shadow;
const SPEED = 8.5;              // faster than walking, slower than sprinting
const HUNT_RANGE = 20;
const FEAR_RANGE = 8;

// A fast hunter that runs away from glowstone.
export class ShadowBunny extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 1.1, hitWidth: 0.9 });
        this.particleColor = 0x6A2CA0;
        buildBunny(this, { fur: 0x1B1426, inner: 0x6A2CA0, eyes: 0xC64BFF });
        this.mesh.scale.setScalar(1.1);
    }

    think(dt, player) {
        this.lookForGlow(dt, FEAR_RANGE, 0.15);
        if (this.onGround && this.jumpTimer <= 0) {
            const hunting = this.distanceTo(player.pos) < HUNT_RANGE;
            if (hunting && !this.hunting) this.mobs.onSound('growl', this.pos);
            this.hunting = hunting;
            this.jumpTimer = hunting || this.glow ? 0.35 : 1.5 + Math.random();
            if (this.glow) this.hop(this.pos.x - this.glow.x, this.pos.z - this.glow.z, SPEED, 8);
            else if (hunting) this.hopTowards(player.pos, SPEED, 8);
            else this.hopRandom(3, 8);
        }
        if (!this.glow) this.touch(player, STATS.damage);
    }
}
