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
        const jelly = this.lambert(0xF2C200);
        jelly.transparent = true;
        jelly.opacity = 0.72;
        const core = this.lambert(0xB98500);
        const white = this.basic(0xffffff);
        const black = this.basic(0x111111);
        this.part(core, [0.42, 0.34, 0.42], [0, 0.32, 0]);
        this.part(jelly, [0.86, 0.6, 0.86], [0, 0.3, 0]);
        this.part(jelly, [0.62, 0.16, 0.62], [0, 0.68, 0]);
        this.part(jelly, [0.98, 0.14, 0.98], [0, 0.07, 0]);
        this.part(white, [0.16, 0.05, 0.02], [-0.24, 0.55, 0.435]);     // shine
        for (const side of [1, -1]) {
            this.blinkers.push(this.part(white, [0.2, 0.22, 0.03], [0.19 * side, 0.4, 0.44]));
            this.blinkers.push(this.part(black, [0.1, 0.12, 0.03], [0.16 * side, 0.39, 0.46]));
        }
        this.part(black, [0.3, 0.09, 0.03], [0, 0.2, 0.44]);
        this.part(white, [0.06, 0.05, 0.03], [0.07, 0.215, 0.455]);     // one tooth
        this.softness = 2.4;
        this.hopSound = 'squish';
        this.mesh.scale.setScalar(size);
    }

    think(dt, player) {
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
