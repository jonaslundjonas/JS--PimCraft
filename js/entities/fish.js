import { MOBS } from '../config.js';
import { Swimmer } from './swimmer.js';

const LOOKS = [[0xFF8A2A, 0xFFFFFF], [0x3F8FE0, 0xFFE12E], [0xC9CED6, 0x8A93A0], [0xE8413A, 0xF2B90F], [0x4FBF6A, 0x1F7A4A]];

// Lives in lakes. Any hit catches it, and it turns into food.
export class Fish extends Swimmer {
    constructor(world, x, y, z) {
        const size = 0.9 + Math.random() * 0.6;
        super(world, x, y, z, { health: MOBS.animals.fish.health, height: 0.4 * size, hitWidth: 0.7, half: 0.28 * size, mass: 0.6, speed: 1.3, fleeSpeed: 3.6, fleeFrom: 4 });
        this.food = 'fish';
        this.voice = 'fish';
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
        this.mesh.scale.setScalar(size);
    }

    // Out of the water it flaps about, towards the water if it can.
    crawl() {
        if (!this.onGround) return;
        this.velocity.set(Math.sin(this.heading) * 2.2, 4.5, Math.cos(this.heading) * 2.2);
        this.onGround = false;
    }

    pose() {
        this.mesh.rotation.z = this.inWater ? 0 : Math.sin(this.beat * 2) * 1.3;
        this.tail.rotation.y = Math.sin(this.beat) * 0.6;
        this.body.rotation.y = Math.sin(this.beat - 1) * 0.12;
    }
}
