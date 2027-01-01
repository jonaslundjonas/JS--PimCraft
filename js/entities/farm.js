import { GRAVITY } from '../config.js';
import { Animal } from './animal.js';

const pick = list => list[Math.floor(Math.random() * list.length)];

export class Cow extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'cow', name: 'steak' }, height: 1.4, hitWidth: 1.2, half: 0.42, mass: 1.6, speed: 1.1 });
        const hide = this.lambert(pick([0x5B3A26, 0x2B2523, 0x9A6238]));
        const white = this.lambert(0xF3EEE6), pink = this.lambert(0xEBA6A6), horn = this.lambert(0xD8D0C0), black = this.basic(0x111111);
        this.part(hide, [0.72, 0.62, 1.15], [0, 0.88, -0.08]);
        this.part(white, [0.74, 0.34, 0.4], [0, 0.9, 0.08]);
        this.part(white, [0.4, 0.3, 0.3], [0.17, 1.06, -0.46]);
        this.part(pink, [0.32, 0.12, 0.3], [0, 0.54, -0.36]);
        this.part(hide, [0.08, 0.5, 0.08], [0, 0.88, -0.7]);
        this.headPart(hide, [0.46, 0.46, 0.4], [0, 1.18, 0.66]);
        this.headPart(white, [0.16, 0.46, 0.02], [0, 1.18, 0.87]);
        this.headPart(pink, [0.4, 0.2, 0.08], [0, 1.03, 0.89]);
        for (const side of [1, -1]) {
            this.headPart(horn, [0.08, 0.16, 0.08], [0.2 * side, 1.47, 0.62]);
            this.headPart(hide, [0.18, 0.1, 0.06], [0.31 * side, 1.3, 0.6]);
            this.blinkers.push(this.headPart(black, [0.07, 0.09, 0.02], [0.15 * side, 1.23, 0.87]));
            this.headPart(black, [0.05, 0.05, 0.02], [0.1 * side, 1.04, 0.935]);
        }
        this.addLegs({ material: white, size: [0.2, 0.6, 0.2], x: 0.23, z: 0.38, top: 0.6 });
    }
}

export class Pig extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'pig', name: 'ham' }, height: 0.95, hitWidth: 1, half: 0.36, speed: 1.4 });
        const skin = this.lambert(pick([0xF2A0A8, 0xF2A0A8, 0xC98A72])), snout = this.lambert(0xD97C88), black = this.basic(0x111111);
        this.part(skin, [0.6, 0.5, 0.9], [0, 0.55, -0.06]);
        this.part(skin, [0.06, 0.06, 0.14], [0.03, 0.68, -0.56]);
        this.part(skin, [0.1, 0.06, 0.06], [0.0, 0.73, -0.62]);
        this.headPart(skin, [0.48, 0.44, 0.38], [0, 0.72, 0.54]);
        this.headPart(snout, [0.24, 0.17, 0.1], [0, 0.65, 0.77]);
        for (const side of [1, -1]) {
            this.headPart(snout, [0.14, 0.13, 0.06], [0.19 * side, 0.96, 0.52]);
            this.blinkers.push(this.headPart(black, [0.06, 0.08, 0.02], [0.15 * side, 0.79, 0.735]));
            this.headPart(black, [0.04, 0.06, 0.02], [0.055 * side, 0.65, 0.825]);
        }
        this.addLegs({ material: skin, size: [0.17, 0.32, 0.17], x: 0.19, z: 0.28, top: 0.32 });
    }
}

export class Sheep extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'sheep', name: 'mutton' }, height: 1.2, hitWidth: 1.1, half: 0.4, speed: 1.2 });
        const wool = this.lambert(pick([0xF4F1EA, 0xF4F1EA, 0xF4F1EA, 0x4A4440, 0xBDB5AC, 0xF7C9D6])), face = this.lambert(0xD9B99A), black = this.basic(0x111111);
        this.part(wool, [0.8, 0.66, 1.05], [0, 0.82, -0.08]);
        this.part(wool, [0.68, 0.78, 0.86], [0, 0.82, -0.08]);
        this.part(wool, [0.2, 0.2, 0.16], [0, 0.94, -0.66]);
        this.headPart(face, [0.34, 0.36, 0.36], [0, 1.06, 0.6]);
        this.headPart(wool, [0.44, 0.24, 0.32], [0, 1.24, 0.5]);
        for (const side of [1, -1]) {
            this.headPart(face, [0.16, 0.08, 0.08], [0.25 * side, 1.12, 0.52]);
            this.blinkers.push(this.headPart(black, [0.06, 0.08, 0.02], [0.1 * side, 1.1, 0.785]));
        }
        this.headPart(this.lambert(0xE08F8F), [0.1, 0.06, 0.02], [0, 0.97, 0.785]);
        this.addLegs({ material: face, size: [0.16, 0.5, 0.16], x: 0.23, z: 0.32, top: 0.5 });
    }
}

export class Chicken extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'chicken', name: 'drumstick' }, height: 0.8, hitWidth: 0.7, half: 0.22, mass: 0.7, speed: 1.5 });
        const feather = this.lambert(pick([0xFFFFFF, 0xFFFFFF, 0xC98A4A, 0x3A3230])), red = this.lambert(0xE8203A), beak = this.lambert(0xF2A51F), black = this.basic(0x111111);
        this.part(feather, [0.36, 0.34, 0.46], [0, 0.4, -0.02]);
        this.part(feather, [0.22, 0.26, 0.12], [0, 0.56, -0.28]);
        this.headPart(feather, [0.24, 0.28, 0.22], [0, 0.72, 0.22]);
        this.headPart(red, [0.06, 0.12, 0.18], [0, 0.9, 0.22]);
        this.headPart(beak, [0.12, 0.07, 0.12], [0, 0.71, 0.38]);
        this.headPart(red, [0.07, 0.09, 0.04], [0, 0.61, 0.33]);
        this.wings = [1, -1].map(side => {
            this.blinkers.push(this.headPart(black, [0.02, 0.05, 0.05], [0.125 * side, 0.76, 0.25]));
            const leg = this.part(beak, [0.05, 0.24, 0.05], [0.09 * side, 0.12, 0]);
            this.part(beak, [0.12, 0.03, 0.16], [0.09 * side, 0.015, 0.05]);
            leg.name = 'leg';
            return this.part(feather, [0.06, 0.24, 0.34], [0.21 * side, 0.42, -0.02]);
        });
    }

    // Flutters down instead of falling.
    think(dt) {
        super.think(dt);
        if (!this.onGround && this.velocity.y < -2.5) this.velocity.y = -2.5;
    }

    pose() {
        super.pose();
        const flap = this.onGround ? (this.panic > 0 ? Math.abs(Math.sin(this.stride * 2)) * 0.7 : 0) : Math.abs(Math.sin(performance.now() / 45));
        this.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * flap; });
    }
}

export class Llama extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'llama', name: 'burger' }, height: 1.8, hitWidth: 1.1, half: 0.4, mass: 1.4, speed: 1.3 });
        const wool = this.lambert(pick([0xD9B98A, 0xF1E7D3, 0x8A5E3C])), light = this.lambert(0xF4E6C8), black = this.basic(0x111111);
        const red = this.lambert(0xD22B2B), gold = this.lambert(0xF2B90F), blue = this.lambert(0x2F6FB0);
        this.part(wool, [0.62, 0.58, 1.0], [0, 1.0, -0.1]);
        this.part(wool, [0.2, 0.24, 0.14], [0, 1.16, -0.66]);
        // A woven blanket.
        this.part(red, [0.66, 0.5, 0.46], [0, 1.08, -0.1]);
        this.part(gold, [0.67, 0.07, 0.47], [0, 0.98, -0.1]);
        this.part(blue, [0.67, 0.07, 0.47], [0, 1.14, -0.1]);
        this.headPart(wool, [0.32, 0.86, 0.3], [0, 1.52, 0.42]);
        this.headPart(wool, [0.36, 0.34, 0.36], [0, 1.88, 0.46]);
        this.headPart(light, [0.22, 0.18, 0.2], [0, 1.82, 0.7]);
        for (const side of [1, -1]) {
            this.headPart(wool, [0.09, 0.24, 0.08], [0.12 * side, 2.14, 0.4]);
            this.blinkers.push(this.headPart(black, [0.06, 0.08, 0.02], [0.12 * side, 1.95, 0.645]));
        }
        this.headPart(black, [0.12, 0.03, 0.02], [0, 1.79, 0.805]);
        this.addLegs({ material: wool, size: [0.18, 0.74, 0.18], x: 0.2, z: 0.34, top: 0.74 });
    }
}

// Hops like the white bunnies, but brown and harmless.
export class Rabbit extends Animal {
    constructor(world, x, y, z) {
        super(world, x, y, z, { food: { animal: 'rabbit', name: 'stew' }, height: 0.75, hitWidth: 0.7, half: 0.22, mass: 0.7, speed: 1 });
        const fur = this.lambert(pick([0xA8784E, 0x8A6A4C, 0xC9B28E, 0x5C4A3E])), light = this.lambert(0xF4EBDD), pink = this.lambert(0xF0B7A6), black = this.basic(0x111111), white = this.basic(0xffffff);
        this.part(fur, [0.34, 0.3, 0.46], [0, 0.24, -0.04]);
        this.part(light, [0.14, 0.14, 0.1], [0, 0.3, -0.31]);
        this.part(fur, [0.28, 0.26, 0.26], [0, 0.46, 0.24]);
        this.part(light, [0.16, 0.1, 0.05], [0, 0.4, 0.38]);
        this.part(pink, [0.05, 0.04, 0.02], [0, 0.45, 0.41]);
        this.ears = [1, -1].map(side => {
            this.blinkers.push(this.part(black, [0.06, 0.07, 0.02], [0.08 * side, 0.5, 0.37]));
            this.part(white, [0.02, 0.02, 0.02], [0.07 * side, 0.52, 0.38]);
            this.part(fur, [0.1, 0.07, 0.22], [0.11 * side, 0.035, -0.08]);
            return this.part(fur, [0.08, 0.3, 0.05], [0.07 * side, 0.7, 0.2], -0.12 * side);
        });
        this.softness = 1.2;
    }

    get steady() { return this.onGround; }

    think(dt) {
        const before = { x: this.velocity.x, z: this.velocity.z };
        super.think(dt);
        const moving = this.moving;
        if (!this.onGround) { this.velocity.x = before.x; this.velocity.z = before.z; return; }
        this.velocity.x = this.velocity.z = 0;
        if (moving && this.jumpTimer <= 0) {
            this.jumpTimer = this.panic > 0 ? 0.12 : this.meal ? 0.2 : 0.5 + Math.random() * 0.6;
            const up = this.leap || 6, air = 2 * up / GRAVITY;
            const speed = this.panic > 0 ? 6 : this.meal ? Math.min(4, this.flatDistanceTo(this.meal.pos) / air) : 2.6;      // not over its food
            this.hop(Math.sin(this.heading), Math.cos(this.heading), speed, up);
        }
    }

    pose() { for (const ear of this.ears) ear.rotation.x = this.onGround ? -0.1 : -0.1 - this.velocity.y * 0.06; }
}

// Sits, croaks and makes big leaps. At home on land and in the water.
export function buildFrog(mob, { skin, belly, eyes, spots }) {
    const s = mob.lambert(skin), b = mob.lambert(belly), d = mob.lambert(spots), e = mob.basic(eyes), black = mob.basic(0x111111);
    mob.part(s, [0.46, 0.2, 0.5], [0, 0.2, -0.02]);
    mob.part(s, [0.4, 0.12, 0.34], [0, 0.32, 0.06]);
    mob.part(b, [0.4, 0.08, 0.46], [0, 0.1, 0]);
    mob.part(black, [0.36, 0.02, 0.02], [0, 0.22, 0.236]);
    for (const [x, z] of [[0.1, -0.14], [-0.12, -0.06], [0.02, 0.0]]) mob.part(d, [0.1, 0.02, 0.1], [x, 0.305, z - 0.04]);
    mob.throat = mob.part(b, [0.26, 0.12, 0.08], [0, 0.13, 0.24]);
    const legs = [];
    for (const side of [1, -1]) {
        mob.part(s, [0.14, 0.14, 0.14], [0.13 * side, 0.41, 0.13]);
        mob.blinkers.push(mob.part(e, [0.1, 0.1, 0.03], [0.14 * side, 0.42, 0.205]));
        mob.blinkers.push(mob.part(black, [0.04, 0.08, 0.03], [0.14 * side, 0.42, 0.215]));
        legs.push(mob.part(s, [0.14, 0.18, 0.34], [0.26 * side, 0.12, -0.14]));
        mob.part(d, [0.16, 0.04, 0.24], [0.28 * side, 0.02, -0.04]);
        mob.part(s, [0.08, 0.16, 0.08], [0.18 * side, 0.08, 0.2]);
        mob.part(d, [0.14, 0.03, 0.14], [0.19 * side, 0.015, 0.25]);
    }
    let breath = Math.random() * 6;
    mob.pose = () => {
        breath += 0.09;
        mob.throat.scale.set(1, 1 + Math.max(0, Math.sin(breath)) * 0.7, 1 + Math.max(0, Math.sin(breath)) * 0.9);
        for (const leg of legs) leg.rotation.x = mob.onGround ? 0 : -0.9;
    };
}

export class Frog extends Rabbit {
    constructor(world, x, y, z) {
        super(world, x, y, z);
        // The same way of moving as a rabbit, in another body.
        this.body.clear();
        this.blinkers = [];
        this.food = 'froglegs';
        this.voice = 'frog';
        this.height = 0.5;
        this.half = 0.24;
        this.hitWidth = 0.7;
        this.amphibious = true;
        this.leap = 7;
        buildFrog(this, { skin: pick([0x5DB53C, 0x3F9A46, 0x8AA83A, 0x2F8F7A]), belly: 0xEDEBB8, eyes: 0xFFD23F, spots: 0x3C7A2A });
    }
}
