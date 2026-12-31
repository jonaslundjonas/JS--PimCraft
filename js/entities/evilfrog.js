import { MOBS } from '../config.js';
import { Mob } from './mob.js';
import { buildFrog } from './farm.js';

const STATS = MOBS.evilfrog;
const HUNT_RANGE = 18;
const TONGUE_RANGE = 6.5;

// Big, purple and hungry. Shoots out its tongue and pulls you in. Water does not
// stop it, but walls do.
export class EvilFrog extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: STATS.health, height: 0.95, hitWidth: 1.2, half: 0.42 });
        this.particleColor = 0x7A2FB0;
        this.amphibious = true;
        this.hopSound = 'squish';
        this.voice = 'croak';
        this.softness = 1.4;
        buildFrog(this, { skin: 0x5A2A86, belly: 0xB8D94A, eyes: 0xFF2A2A, spots: 0x2B1244 });
        const horn = this.lambert(0xE8E0C8), tongue = this.basic(0xFF5F8F);
        for (const side of [1, -1]) {
            this.part(horn, [0.05, 0.12, 0.05], [0.16 * side, 0.53, 0.1], -0.3 * side);
            this.part(horn, [0.04, 0.07, 0.03], [0.1 * side, 0.18, 0.25]);
        }
        this.tongue = this.part(tongue, [0.1, 0.05, 1], [0, 0.2, 0.7]);
        this.tongue.visible = false;
        this.tongueTimer = 1.5;
        this.reach = 0;
        this.mesh.scale.setScalar(1.8);
    }

    think(dt, player) {
        const distance = this.distanceTo(player.pos);
        const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z;
        const hunting = distance < HUNT_RANGE;
        if (hunting && !this.hunting) this.mobs.onSound('croak', this.pos);
        this.hunting = hunting;
        this.tongueTimer -= dt;
        this.reach = Math.max(0, this.reach - dt * 4);
        this.tongue.visible = this.reach > 0;
        if (this.tongue.visible) {
            const long = Math.sin(Math.min(1, this.reach) * Math.PI) * this.aim / 1.8;
            this.tongue.scale.z = Math.max(0.05, long);
            this.tongue.position.z = 0.22 + long / 2;
        }

        if (hunting) this.face(dx, dz);
        if (hunting && distance < TONGUE_RANGE && this.tongueTimer <= 0 && this.onGround) {
            this.tongueTimer = 0.4;
            if (this.canSee(player)) {
                this.tongueTimer = 3;
                this.jumpTimer = 0.7;
                this.reach = 1;
                this.aim = distance;
                this.mobs.onSound('tongue', this.pos);
                const before = player.health;
                player.damage(STATS.damage);
                if (player.health < before) {       // not when a shield stops it
                    player.velocity.x -= dx / distance * 13;
                    player.velocity.z -= dz / distance * 13;
                    player.velocity.y = 4;
                }
            }
        }
        if (this.onGround && this.jumpTimer <= 0) {
            this.jumpTimer = hunting ? 0.8 + Math.random() * 0.5 : 1.5 + Math.random() * 2;
            if (hunting && distance > 2.5) this.hopTowards(player.pos, 5.5, 8.8);
            else this.hopRandom(3.5, 8);
        }
        this.touch(player, STATS.damage);
    }
}
