import { MOBS } from '../config.js';
import { Swimmer } from './swimmer.js';

const SHELLS = [[0x3F7D3A, 0x2C5A2A], [0x6B7A32, 0x4A5522], [0x8A5E34, 0x5E3E22], [0x2F7A6E, 0x1F544C]];

// Glides through lakes and comes up for air. On land it walks, slowly, back to the water.
export class Turtle extends Swimmer {
    constructor(world, x, y, z) {
        super(world, x, y, z, { health: MOBS.animals.turtle.health, height: 0.45, hitWidth: 0.95, half: 0.38, mass: 1.5, speed: 0.75, fleeSpeed: 1.7, fleeFrom: 2.5 });
        this.food = 'seaweed';
        this.voice = 'turtle';
        this.particleColor = 0x5DB53C;
        const [shell, dark] = SHELLS[Math.floor(Math.random() * SHELLS.length)];
        const top = this.lambert(shell), plate = this.lambert(dark), skin = this.lambert(0x8DB255), belly = this.lambert(0xE8DCA0), black = this.basic(0x111111), white = this.basic(0xffffff);
        this.part(belly, [0.56, 0.08, 0.66], [0, 0.1, 0]);
        this.part(plate, [0.68, 0.08, 0.78], [0, 0.17, 0]);
        this.part(top, [0.58, 0.12, 0.68], [0, 0.26, 0]);
        this.part(top, [0.38, 0.08, 0.46], [0, 0.35, 0]);
        for (const [px, pz] of [[0, 0], [0.17, 0.2], [-0.17, 0.2], [0.17, -0.2], [-0.17, -0.2]]) {
            this.part(plate, [0.13, 0.03, 0.14], [px, px ? 0.32 : 0.395, pz]);
        }
        this.head = new THREE.Group();
        this.head.position.set(0, 0.2, 0.36);
        this.head.add(this.part(skin, [0.13, 0.12, 0.16], [0, 0, 0.04]), this.part(skin, [0.22, 0.2, 0.22], [0, 0.03, 0.2]));
        for (const side of [1, -1]) {
            const eye = this.part(black, [0.03, 0.07, 0.06], [0.11 * side, 0.07, 0.24]);
            this.blinkers.push(eye);
            this.head.add(eye, this.part(white, [0.02, 0.03, 0.02], [0.122 * side, 0.09, 0.255]));
        }
        this.head.add(this.part(black, [0.14, 0.015, 0.02], [0, -0.02, 0.308]));
        this.body.add(this.head);
        this.part(skin, [0.08, 0.05, 0.14], [0, 0.13, -0.44]);
        // Front flippers are long, the back ones short.
        this.flippers = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
            const joint = new THREE.Group();
            joint.position.set(0.28 * sx, 0.13, 0.24 * sz);
            const long = sz > 0 ? 0.36 : 0.22;
            joint.add(this.part(skin, [long, 0.05, 0.16], [long / 2 * sx, 0, 0]));
            this.body.add(joint);
            return { joint, sx, sz };
        });
        this.air = 10 + Math.random() * 20;
    }

    get stepHeight() { return 1; }
    get lastsDry() { return 90; }

    // Now and then it comes up to breathe.
    newClimb() {
        if (this.air < 0) { this.air = 20 + Math.random() * 15; return 0.7; }
        return (Math.random() - 0.6) * 0.5;
    }

    update(dt, player) {
        this.air -= dt;
        super.update(dt, player);
        this.blinkTimer -= dt;
        if (this.blinkTimer < -0.15) {
            this.blinkTimer = 2 + Math.random() * 4;
            if (Math.random() < 0.08) this.mobs.onVoice(this);
        }
        for (const eye of this.blinkers) eye.scale.y = this.blinkTimer < 0 ? 0.12 : 1;
    }

    crawl() {
        this.pace = 0.6;
        this.velocity.x = Math.sin(this.heading) * this.pace;
        this.velocity.z = Math.cos(this.heading) * this.pace;
    }

    pose() {
        const swimming = this.inWater, wave = Math.sin(this.beat * 0.5);
        for (const { joint, sx, sz } of this.flippers) {
            joint.rotation.z = swimming ? wave * 0.55 * sx * (sz > 0 ? 1 : 0.4) : -0.25 * sx;
            joint.rotation.y = (swimming ? 0.35 * sx * sz : Math.sin(this.beat + (sx * sz > 0 ? 0 : Math.PI)) * 0.45) * (sz > 0 ? 1 : 0.7);
        }
        this.head.rotation.x = Math.sin(this.beat * 0.2) * 0.12;
        this.body.rotation.x = swimming ? -this.climb * 0.5 : 0;
        this.body.position.y = swimming ? wave * 0.03 : 0;
    }
}
