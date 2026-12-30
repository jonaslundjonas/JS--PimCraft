import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.bunny;
const SPEED = 3;
const ANGRY_SPEED = 4.5;
const ANGRY_RANGE = 12;

// Hops around, gathers at glowstone, and attacks when you come close.
export class Bunny extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 1, hitWidth: 0.8 });
        this.angry = false;

        const white = this.lambert(0xffffff);
        const pink = this.lambert(0xffb6c1);
        const red = this.basic(0xff0000);
        this.part(white, [0.5, 0.4, 0.6], [0, 0.2, 0]);
        this.part(white, [0.35, 0.35, 0.35], [0, 0.5, 0.3]);
        for (const side of [1, -1]) {
            this.part(white, [0.08, 0.4, 0.1], [0.1 * side, 0.8, 0.3]);
            this.part(pink, [0.04, 0.3, 0.05], [0.1 * side, 0.8, 0.33]);
            this.part(red, [0.08, 0.08, 0.01], [0.08 * side, 0.55, 0.48]);
        }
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

        const level = this.pos.y - player.pos.y;
        if (this.flatDistanceTo(player.pos) < 1.1 && level > -1.2 && level < 1.8) {
            player.damage(STATS.damage, this.pos);
        }
    }
}
