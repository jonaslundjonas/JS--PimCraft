import { GRAVITY, MOBS } from '../config.js';
import { Mob } from './mob.js';

const LOOKS = [[0xFF8A2A, 0xFFFFFF], [0x3F8FE0, 0xFFE12E], [0xC9CED6, 0x8A93A0], [0xE8413A, 0xF2B90F], [0x4FBF6A, 0x1F7A4A]];

// Lives in lakes. Any hit catches it, and it turns into food.
export class Fish extends Mob {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: MOBS.animals.fish.health, height: 0.4, hitWidth: 0.7, half: 0.18, mass: 0.6 });
        this.food = 'fish';
        this.voice = 'fish';
        this.kept = false;
        this.particleColor = 0x9CCBFF;
        const [main, stripe] = LOOKS[Math.floor(Math.random() * LOOKS.length)];
        const skin = this.lambert(main), fin = this.lambert(stripe), white = this.basic(0xffffff), black = this.basic(0x111111);
        this.part(skin, [0.16, 0.26, 0.44], [0, 0.2, 0.02]);
        this.part(skin, [0.12, 0.18, 0.12], [0, 0.2, 0.28]);
        this.part(fin, [0.17, 0.27, 0.08], [0, 0.2, 0.08]);
        this.part(fin, [0.04, 0.12, 0.2], [0, 0.38, 0]);
        this.tail = this.part(fin, [0.04, 0.26, 0.16], [0, 0.2, -0.28]);
        for (const side of [1, -1]) {
            this.part(white, [0.02, 0.07, 0.07], [0.075 * side, 0.24, 0.27]);
            this.part(black, [0.02, 0.04, 0.04], [0.082 * side, 0.24, 0.28]);
            this.part(fin, [0.1, 0.03, 0.08], [0.1 * side, 0.12, 0.1], -0.5 * side);
        }
        this.mesh.scale.setScalar(0.9 + Math.random() * 0.6);
        this.heading = Math.random() * Math.PI * 2;
        this.climb = 0;
        this.turnTimer = 0;
        this.beat = Math.random() * 6;
    }

    wet(x, y, z) { return this.world.liquidAt(x, y, z) === 'water'; }

    update(dt, player) {
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
            if (this.flashTimer <= 0) this.setFlash(0x000000);
        }
        const p = this.pos;
        if (!this.wet(p.x, p.y + 0.2, p.z)) {
            // Out of the water it flaps about, and falls back in if it can.
            this.velocity.y -= GRAVITY * dt;
            const land = this.world.isSolid(Math.floor(p.x), Math.floor(p.y + this.velocity.y * dt), Math.floor(p.z));
            if (land) this.velocity.set((Math.random() - 0.5) * 3, 3, (Math.random() - 0.5) * 3);
            else p.addScaledVector(this.velocity, dt);
            this.mesh.rotation.z += dt * 9;
            this.dryTime = (this.dryTime || 0) + dt;
            if (this.dryTime > 12 && !this.kept) this.mobs.remove(this);
            return;
        }
        this.dryTime = 0;
        this.mesh.rotation.z = 0;

        const away = this.flatDistanceTo(player.pos);
        const scared = away < 4 && Math.abs(player.pos.y - p.y) < 4;
        this.turnTimer -= dt;
        if (scared) this.heading = Math.atan2(p.x - player.pos.x, p.z - player.pos.z) + Math.sin(this.beat) * 0.4;
        else if (this.turnTimer <= 0) {
            this.turnTimer = 1 + Math.random() * 3;
            this.heading += (Math.random() - 0.5) * 2.2;
            this.climb = (Math.random() - 0.5) * 0.8;
        }
        const speed = scared ? 3.6 : 1.3;
        const dx = Math.sin(this.heading), dz = Math.cos(this.heading);
        if (this.wet(p.x + dx * 0.8, p.y + 0.2, p.z + dz * 0.8)) {
            p.x += dx * speed * dt;
            p.z += dz * speed * dt;
        } else this.heading += dt * 5 * (this.climb > 0 ? 1 : -1);
        const y = p.y + this.climb * dt;
        if (this.wet(p.x, y + 0.5, p.z) && this.wet(p.x, y - 0.1, p.z)) p.y = y; else this.climb *= -1;

        let turn = this.heading - this.mesh.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        this.mesh.rotation.y += turn * Math.min(1, dt * 7);
        this.beat += dt * (6 + speed * 3);
        this.tail.rotation.y = Math.sin(this.beat) * 0.6;
        this.body.rotation.y = Math.sin(this.beat - 1) * 0.12;
    }
}
