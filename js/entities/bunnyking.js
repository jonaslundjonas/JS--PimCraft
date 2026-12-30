import { MOBS } from '../config.js';
import { Mob } from './mob.js';
import { Bunny, buildBunny } from './bunny.js';

const STATS = MOBS.king;
const SLAM_RANGE = 4.5;
const MAX_GUARDS = 8;

// The boss: comes when you have hunted enough bunnies. Big jumps that shake the
// ground where he lands, and he calls bunnies to help.
export class BunnyKing extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 2.8, hitWidth: 2, half: 0.8, mass: 5 });
        this.particleColor = 0xFFD700;
        this.callTimer = 6;
        this.falling = false;
        buildBunny(this, { fur: 0xF3EAFF, inner: 0xFF5FA8, eyes: 0xFF0000 });
        const gold = this.lambert(0xFFD233);
        const cape = this.lambert(0xB01030);
        const trim = this.lambert(0xFFF6E8);
        const ruby = this.basic(0xFF2D55);
        this.part(gold, [0.42, 0.09, 0.4], [0, 0.745, 0.28]);
        for (const [cx, cz] of [[0.17, 0.12], [-0.17, 0.12], [0.17, 0.44], [-0.17, 0.44], [0, 0.44]]) {
            this.part(gold, [0.08, 0.12, 0.08], [cx, 0.83, cz]);
        }
        this.part(ruby, [0.08, 0.06, 0.02], [0, 0.745, 0.49]);
        this.part(cape, [0.56, 0.1, 0.6], [0, 0.47, -0.08]);
        this.part(cape, [0.58, 0.42, 0.07], [0, 0.26, -0.45], 0);
        this.part(trim, [0.6, 0.07, 0.09], [0, 0.07, -0.45]);
        this.part(trim, [0.5, 0.1, 0.12], [0, 0.48, 0.18]);
        this.part(gold, [0.1, 0.1, 0.04], [0, 0.42, 0.26]);
        for (const side of [1, -1]) this.part(this.lambert(0x3A2030), [0.13, 0.04, 0.03], [0.12 * side, 0.685, 0.485], -0.4 * side);
        this.mesh.scale.setScalar(2.8);
    }

    think(dt, player) {
        const landed = this.onGround && this.falling;
        this.falling = !this.onGround;
        if (landed) this.slam(player);

        this.callTimer -= dt;
        if (this.callTimer <= 0) {
            this.callTimer = 9;
            for (let i = 0; i < 2 && this.mobs.count(Bunny) < MAX_GUARDS; i++) {
                const bunny = this.mobs.add(new Bunny(this.world, this.pos.x, this.pos.y + 1, this.pos.z));
                bunny.velocity.set((Math.random() - 0.5) * 8, 8, (Math.random() - 0.5) * 8);
            }
        }
        if (this.onGround) {
            this.face(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
            if (this.jumpTimer <= 0) {
                this.jumpTimer = 1.4;
                this.hopTowards(player.pos, Math.min(6, 1.5 * this.flatDistanceTo(player.pos)), 13);
            }
        }
        this.touch(player, STATS.damage);
    }

    slam(player) {
        this.mobs.onSlam(this.pos);
        // Jump to avoid it.
        if (player.onGround && this.distanceTo(player.pos) < SLAM_RANGE) player.damage(STATS.damage * 0.75, this.pos);
    }
}
