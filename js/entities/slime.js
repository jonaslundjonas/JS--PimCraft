import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const STATS = MOBS.slime;

// Bounces after you, and splits into two small ones when defeated.
export class MustardSlime extends Mob {
    constructor(world, x, y, z, small = false) {
        const size = small ? 0.5 : 1;
        super(world, x, y, z, {
            health: small ? 1 : STATS.health, height: 0.8 * size, hitWidth: size, half: 0.4 * size
        });
        this.small = small;
        this.particleColor = 0xE8B800;
        const jelly = this.lambert(0xE8B800);
        jelly.transparent = true;
        jelly.opacity = 0.8;
        const core = this.lambert(0xA87800);
        const white = this.basic(0xffffff);
        const black = this.basic(0x000000);
        this.part(core, [0.4, 0.35, 0.4], [0, 0.35, 0]);
        this.part(jelly, [0.85, 0.75, 0.85], [0, 0.38, 0]);
        for (const side of [1, -1]) {
            this.part(white, [0.18, 0.2, 0.02], [0.2 * side, 0.48, 0.44]);
            this.part(black, [0.08, 0.1, 0.02], [0.18 * side, 0.46, 0.455]);
        }
        this.part(black, [0.26, 0.05, 0.02], [0, 0.26, 0.44]);
        this.size = size;
        this.mesh.scale.setScalar(size);
    }

    think(dt, player) {
        // Stretches in the air and flattens on the ground.
        const stretch = this.onGround ? 0.85 : 1.15;
        this.mesh.scale.y += (this.size * stretch - this.mesh.scale.y) * Math.min(1, dt * 12);
        if (this.onGround && this.jumpTimer <= 0) {
            const angry = this.distanceTo(player.pos) < 14;
            this.jumpTimer = angry ? 0.7 : 1.5 + Math.random();
            if (angry) this.hopTowards(player.pos, 4, 9);
            else this.hopRandom(2.5, 7);
        }
        this.touch(player, this.small ? STATS.damage / 2 : STATS.damage);
    }

    onDeath() {
        if (this.small) return;
        for (const side of [-1, 1]) {
            const baby = this.mobs.add(new MustardSlime(this.world, this.pos.x + side * 0.15, this.pos.y + 0.1, this.pos.z, true));
            baby.velocity.set(side * 3, 6, (Math.random() - 0.5) * 3);
        }
    }
}
