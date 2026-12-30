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
        const gold = this.lambert(0xFFD700);
        const cape = this.lambert(0xB01030);
        this.part(gold, [0.4, 0.08, 0.4], [0, 0.71, 0.3]);
        for (const [cx, cz] of [[0.16, 0.14], [-0.16, 0.14], [0.16, 0.46], [-0.16, 0.46], [0, 0.46]]) {
            this.part(gold, [0.07, 0.12, 0.07], [cx, 0.8, cz]);
        }
        this.part(cape, [0.56, 0.44, 0.08], [0, 0.24, -0.32]);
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
