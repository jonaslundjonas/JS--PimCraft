import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.hotdog;
const RUN_SPEED = 9.5;          // faster than walking, slower than sprinting
const SCARE_RANGE = 15;

// Dances until you come close, then runs. Heals you when caught.
export class HotDog extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 1.2, hitWidth: 0.8 });
        this.particleColor = 0xFFD700;
        this.scared = false;
        this.danceOffset = Math.random() * 100;

        const bun = this.lambert(0xF5DEB3);
        const meat = this.lambert(0xA52A2A);
        const mustard = this.lambert(0xFFD700);
        const black = this.basic(0x000000);
        this.part(meat, [0.3, 0.9, 0.3], [0, 0.6, 0]);
        this.part(mustard, [0.1, 0.8, 0.05], [0, 0.6, 0.16]);
        this.part(black, [0.35, 0.1, 0.05], [0, 0.8, 0.18]);
        for (const side of [1, -1]) {
            this.part(bun, [0.2, 0.8, 0.35], [0.2 * side, 0.6, 0]);
            this.part(bun, [0.05, 0.3, 0.05], [0.35 * side, 0.7, 0], -0.5 * side);
            this.part(bun, [0.05, 0.3, 0.05], [0.1 * side, 0.15, 0]);
        }
    }

    think(dt, player, time) {
        this.lookForGlow(dt, 25);
        const distance = this.distanceTo(player.pos);
        if (distance < SCARE_RANGE) this.scared = true;
        else if (distance > SCARE_RANGE * 2) this.scared = false;

        const atGlow = this.glow && this.flatDistanceTo(this.glow) < 3;
        const dancing = !this.scared && this.onGround && (!this.glow || atGlow);
        this.mesh.rotation.z = dancing ? Math.sin(time * 10 + this.danceOffset) * 0.2 : 0;
        if (dancing) this.mesh.rotation.y += dt * (atGlow ? 5 : 1);

        if (!this.onGround || this.jumpTimer > 0) return;
        if (this.scared) {
            this.jumpTimer = 0.3;
            this.hop(this.pos.x - player.pos.x, this.pos.z - player.pos.z, RUN_SPEED, 6);
        } else if (this.glow && this.flatDistanceTo(this.glow) > 1.5) {
            this.jumpTimer = 0.5;
            this.hopTowards(this.glow, RUN_SPEED, 6);
        } else if (!this.glow) {
            this.jumpTimer = 1 + Math.random() * 2;
            if (Math.random() > 0.5) this.hopRandom(2, 5);
        }
    }

    onHit() { this.scared = true; }
    onDeath(player) { player.heal(STATS.heal); }
}
