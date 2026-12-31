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
        const stone = this.lambert(0x868891);
        const dark = this.lambert(0x5B5D66);
        const moss = this.lambert(0x5FA24C);
        const flower = this.lambert(0xFF5FA8);
        this.eyes = this.basic(0x223344);
        this.softness = 0.25;
        this.hopSound = null;
        this.part(stone, [1.04, 0.56, 0.66], [0, 1.36, 0]);
        this.part(dark, [0.78, 0.4, 0.54], [0, 0.92, 0]);
        this.part(dark, [0.52, 0.42, 0.46], [0, 1.84, 0.06]);
        this.part(stone, [0.58, 0.12, 0.5], [0, 2.0, 0.08]);            // brow
        this.part(moss, [0.5, 0.08, 0.4], [-0.02, 2.09, 0.04]);
        this.part(moss, [0.7, 0.1, 0.5], [0.12, 1.67, -0.05]);
        this.part(moss, [0.3, 0.2, 0.04], [-0.3, 1.5, 0.33]);
        this.part(flower, [0.1, 0.1, 0.1], [0.12, 2.17, 0.02]);
        this.part(this.eyes, [0.05, 0.34, 0.03], [0.06, 1.34, 0.335], 0.5);     // glowing crack
        this.part(this.eyes, [0.05, 0.22, 0.03], [-0.03, 1.2, 0.335], -0.6);
        this.arms = [];
        for (const side of [1, -1]) {
            this.part(stone, [0.36, 0.5, 0.42], [0.24 * side, 0.5, 0]);
            this.part(dark, [0.42, 0.26, 0.54], [0.25 * side, 0.13, 0.05]);
            this.part(moss, [0.4, 0.1, 0.42], [0.68 * side, 1.66, 0]);
            const arm = this.part(stone, [0.34, 0.7, 0.4], [0.7 * side, 1.26, 0]);
            const fist = this.part(dark, [0.42, 0.44, 0.48], [0, -0.5, 0.02]);
            arm.add(fist);
            this.arms.push(arm);
            this.part(this.eyes, [0.12, 0.08, 0.03], [0.13 * side, 1.86, 0.29]);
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
            this.steps = (this.steps || 0) + 1;
            if (this.steps % 2) this.mobs.onSound('stomp', this.pos);
        }
        this.touch(player, STATS.damage);
    }

    wake() {
        if (!this.awake && this.mobs) this.mobs.onSound('growl', this.pos);
        this.awake = true;
    }
    onHit() { this.wake(); }
}
