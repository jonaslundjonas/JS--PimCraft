import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.chili;
const RANGE = 18;
const TOO_CLOSE = 7;

// Keeps its distance and spits fire when it can see you.
export class ChiliSpitter extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 1.5, hitWidth: 0.8 });
        this.particleColor = 0xFF3B1F;
        this.fireTimer = 2;
        const red = this.lambert(0xD91E18);
        const green = this.lambert(0x2E9E3A);
        const yellow = this.basic(0xFFE12E);
        const black = this.basic(0x000000);
        this.part(red, [0.5, 0.5, 0.5], [0, 1.0, 0]);
        this.part(red, [0.38, 0.4, 0.38], [0, 0.58, 0]);
        this.part(red, [0.22, 0.3, 0.22], [0.05, 0.26, 0], 0.25);
        this.part(green, [0.4, 0.1, 0.4], [0, 1.29, 0]);
        this.part(green, [0.1, 0.24, 0.1], [0.04, 1.42, 0], -0.3);
        for (const side of [1, -1]) {
            this.part(yellow, [0.12, 0.1, 0.02], [0.12 * side, 1.08, 0.26]);
            this.part(black, [0.18, 0.04, 0.02], [0.12 * side, 1.16, 0.265], 0.4 * side);
            this.part(green, [0.08, 0.14, 0.08], [0.1 * side, 0.07, 0]);
        }
        this.part(black, [0.16, 0.14, 0.02], [0, 0.88, 0.26]);
    }

    think(dt, player) {
        const distance = this.distanceTo(player.pos);
        this.fireTimer -= dt;
        const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z;
        if (distance < RANGE) this.face(dx, dz);

        if (distance < RANGE && this.fireTimer <= 0) {
            this.fireTimer = 0.5;
            if (this.canSee(player)) {
                this.fireTimer = 2.4;
                const mouth = new THREE.Vector3(this.pos.x, this.pos.y + 0.95, this.pos.z);
                const aim = player.eye.sub(mouth);
                aim.y -= 0.5;
                this.mobs.projectiles.fire('fireball', mouth, aim, 11, { owner: 'mob', damage: STATS.damage });
            }
        }
        if (this.onGround && this.jumpTimer <= 0) {
            this.jumpTimer = 1 + Math.random();
            if (distance < TOO_CLOSE) {
                this.jumpTimer = 0.4;
                this.hop(-dx, -dz, 4, 7);
            } else if (distance < RANGE) this.hop(dz, -dx, Math.random() < 0.5 ? 2.5 : -2.5, 5);
            else this.hopRandom(2, 6);
            if (distance < RANGE) this.face(dx, dz);
        }
    }
}
