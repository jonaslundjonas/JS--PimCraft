import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.hotdog;
const RUN_SPEED = 9.5;          // faster than walking, slower than sprinting
const SCARE_RANGE = 15;

// Dances until you come close, then runs. Heals you when caught.
export class HotDog extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 1.25, hitWidth: 0.8 });
        this.particleColor = 0xFFD700;
        this.scared = false;
        this.danceOffset = Math.random() * 100;

        const bun = this.lambert(0xE9B872);
        const bunInside = this.lambert(0xFFF0CF);
        const meat = this.lambert(0xB5402F);
        const mustard = this.lambert(0xFFD21F);
        const black = this.basic(0x111111);
        const shine = this.basic(0x9FD8FF);
        const shoes = this.lambert(0xE8203A);
        const white = this.lambert(0xffffff);
        this.part(meat, [0.28, 0.9, 0.28], [0, 0.72, 0.02]);
        this.part(meat, [0.2, 0.1, 0.2], [0, 1.2, 0.02]);
        for (let i = 0; i < 6; i++) this.part(mustard, [0.1, 0.12, 0.05], [i % 2 ? 0.05 : -0.05, 0.4 + i * 0.1, 0.17]);
        this.part(black, [0.36, 0.11, 0.05], [0, 1.02, 0.18]);          // sunglasses
        for (const side of [1, -1]) {
            this.part(shine, [0.05, 0.03, 0.02], [0.1 * side + 0.03, 1.04, 0.21]);
            this.part(bun, [0.18, 0.84, 0.36], [0.21 * side, 0.7, -0.02]);
            this.part(bunInside, [0.03, 0.74, 0.28], [0.115 * side, 0.7, 0.03]);
            this.part(bun, [0.12, 0.7, 0.28], [0.32 * side, 0.7, -0.02]);
            this.part(white, [0.1, 0.1, 0.1], [0.5 * side, 0.92, 0.04]);
            this.part(black, [0.05, 0.05, 0.24], [0.1 * side, 0.2, -0.02]).scale.set(1, 4, 0.22);
            this.part(shoes, [0.13, 0.09, 0.22], [0.1 * side, 0.045, 0.05]);
        }
        this.part(black, [0.12, 0.03, 0.02], [0, 0.93, 0.17]);
        this.arms = [1, -1].map(side => this.part(black, [0.2, 0.05, 0.05], [0.42 * side, 0.84, 0.02], 0.7 * side));
    }

    think(dt, player, time) {
        this.lookForGlow(dt, 25);
        const distance = this.distanceTo(player.pos);
        if (distance < SCARE_RANGE) this.scared = true;
        else if (distance > SCARE_RANGE * 2) this.scared = false;

        const atGlow = this.glow && this.flatDistanceTo(this.glow) < 3;
        const dancing = !this.scared && this.onGround && (!this.glow || atGlow);
        this.mesh.rotation.z = dancing ? Math.sin(time * 10 + this.danceOffset) * 0.2 : 0;
        this.arms.forEach((arm, i) => { arm.rotation.z = (i ? -1 : 1) * (0.7 + (dancing ? Math.sin(time * 10 + i * 2) * 0.5 : 0)); });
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
