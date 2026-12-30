import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.golem;
const WAKE_RANGE = 12;

// Stands still like a rock until you come near. Slow, strong and hard to push.
export class StoneGolem extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 2.1, hitWidth: 1.3, half: 0.45, mass: 4 });
        this.particleColor = 0x8A8A8A;
        this.awake = false;
        const stone = this.lambert(0x7D7D7D);
        const dark = this.lambert(0x555555);
        const moss = this.lambert(0x4E804A);
        this.eyes = this.basic(0x223344);
        this.part(stone, [1.0, 0.9, 0.6], [0, 1.15, 0]);
        this.part(dark, [0.5, 0.45, 0.45], [0, 1.82, 0.05]);
        this.part(moss, [1.04, 0.12, 0.64], [0, 1.58, 0]);
        this.arms = [];
        for (const side of [1, -1]) {
            this.part(dark, [0.34, 0.7, 0.4], [0.27 * side, 0.35, 0]);
            this.arms.push(this.part(stone, [0.3, 1.0, 0.36], [0.68 * side, 1.05, 0]));
            this.part(this.eyes, [0.12, 0.08, 0.02], [0.12 * side, 1.86, 0.285]);
        }
    }

    think(dt, player, time) {
        const distance = this.distanceTo(player.pos);
        if (distance < WAKE_RANGE) this.wake();
        else if (distance > WAKE_RANGE * 2) this.awake = false;
        this.eyes.color.setHex(this.awake ? 0x40E0FF : 0x223344);
        this.arms.forEach((arm, i) => { arm.rotation.x = this.awake ? Math.sin(time * 6 + i * Math.PI) * 0.6 : 0; });
        if (!this.awake) return;
        if (this.onGround && this.jumpTimer <= 0) {
            this.jumpTimer = 0.25;
            this.hopTowards(player.pos, 2.6, 3);
        }
        this.touch(player, STATS.damage);
    }

    wake() { this.awake = true; }
    onHit() { this.wake(); }
}
