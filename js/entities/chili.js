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
        const red = this.lambert(0xDB2A1E);
        const lightRed = this.lambert(0xFF6A4A);
        const green = this.lambert(0x3FA546);
        const yellow = this.basic(0xFFE12E);
        const black = this.basic(0x1A0505);
        const ember = this.basic(0xFF9A1F);
        this.part(red, [0.54, 0.46, 0.54], [0, 1.02, 0]);
        this.part(red, [0.44, 0.34, 0.44], [0, 0.66, 0]);
        this.part(red, [0.3, 0.24, 0.3], [0.03, 0.42, 0], 0.15);
        this.part(red, [0.16, 0.2, 0.16], [0.1, 0.24, 0], 0.45);
        this.part(lightRed, [0.08, 0.4, 0.03], [-0.17, 0.96, 0.272]);
        this.part(green, [0.44, 0.09, 0.44], [0, 1.29, 0]);
        this.part(green, [0.12, 0.2, 0.12], [0.03, 1.42, 0], -0.25);
        this.part(green, [0.18, 0.08, 0.1], [0.11, 1.53, 0], -0.5);
        for (const side of [1, -1]) {
            this.part(green, [0.12, 0.1, 0.46], [0.24 * side, 1.23, 0]);
            this.blinkers.push(this.part(yellow, [0.14, 0.13, 0.03], [0.12 * side, 1.08, 0.275]));
            this.blinkers.push(this.part(black, [0.05, 0.09, 0.03], [0.1 * side, 1.07, 0.29]));
            this.part(black, [0.2, 0.05, 0.03], [0.13 * side, 1.18, 0.285], 0.42 * side);
            this.part(green, [0.12, 0.07, 0.2], [0.12 * side, 0.035, 0.04]);
            this.part(green, [0.05, 0.22, 0.05], [0.11 * side, 0.15, 0]);
        }
        this.part(black, [0.22, 0.14, 0.03], [0, 0.88, 0.275]);
        this.ember = this.part(ember, [0.12, 0.07, 0.03], [0, 0.86, 0.29]);
        // The mouth glows brighter just before it spits.
        this.pose = () => this.ember.scale.setScalar(this.fireTimer < 0.6 ? 1.5 : 0.7);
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
                this.mobs.onSound('spit', this.pos);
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
