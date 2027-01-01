import { BunnyKing } from './entities/bunnyking.js';
import { Dragon } from './entities/dragon.js';

const LASTS = 30;               // seconds before a bubble is worn out
const KING_LASTS = 6;           // he is too strong to be held for long
const LIFT = 1;                 // seconds to come off the ground before touching things makes it burst
const HEIGHT = 13;              // how far up it floats
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
const SLANTS = [[0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0.7, -0.7, 0], [-0.7, -0.7, 0], [0, -0.7, 0.7], [0, -0.7, -0.7]];

// The thin skin of a soap bubble: clear in the middle, colorful at the edge.
export function bubbleMaterial() {
    return new THREE.ShaderMaterial({
        vertexShader: `varying vec3 facing; varying vec3 look;
            void main() {
                vec4 seen = modelViewMatrix * vec4(position, 1.0);
                facing = normalize(normalMatrix * normal);
                look = normalize(-seen.xyz);
                gl_Position = projectionMatrix * seen;
            }`,
        fragmentShader: `varying vec3 facing; varying vec3 look;
            void main() {
                float rim = pow(1.0 - max(0.0, dot(facing, look)), 2.2);
                vec3 film = 0.62 + 0.38 * cos(6.28 * (rim * 1.3 + facing.y * 0.35 + vec3(0.0, 0.33, 0.67)));
                float shine = smoothstep(0.93, 0.97, dot(facing, normalize(vec3(-0.45, 0.6, 0.66))));
                gl_FragColor = vec4(mix(film, vec3(1.0), shine), 0.1 + rim * 0.75 + shine * 0.7);
            }`,
        transparent: true, depthWrite: false
    });
}

// Creatures caught in a bubble. It rises like a balloon and drifts on the wind,
// until it touches something. Nobody gets hurt: the creature drops out and goes on.
export class Bubbles {
    constructor(scene, world, mobs) {
        Object.assign(this, { scene, world, mobs });
        this.list = [];
        this.geometry = new THREE.SphereGeometry(1, 24, 16);
        this.material = bubbleMaterial();
        this.onPop = () => {};          // (position, size)
        this.onCatch = () => {};        // (position)
    }

    // Returns why not, or null when it is caught.
    capture(mob) {
        if (mob instanceof Dragon) return 'THE DRAGON IS TOO BIG FOR A BUBBLE';
        if (this.wet(mob.pos.x, mob.pos.y + mob.height * 0.5, mob.pos.z)) return 'BUBBLES DO NOT WORK IN WATER';
        if (mob.bubble) return '';
        const mesh = new THREE.Mesh(this.geometry, this.material);
        mesh.scale.setScalar(0.01);
        this.scene.add(mesh);
        mob.bubble = {
            mob, mesh, age: 0, start: mob.pos.y, wind: Math.random() * 6, spin: Math.random() < 0.5 ? 1 : -1,
            size: Math.max(mob.height, mob.hitWidth) * 0.62 + 0.2,
            lasts: mob instanceof BunnyKing ? KING_LASTS : LASTS
        };
        this.list.push(mob.bubble);
        mob.velocity.set(0, 0, 0);
        mob.onGround = false;
        this.onCatch(mob.pos);
        return null;
    }

    wet(x, y, z) { return this.world.liquidAt(x, y, z) !== null; }
    solid(x, y, z) { return this.world.isSolid(Math.floor(x), Math.floor(y), Math.floor(z)); }

    middle({ mob }) { return new THREE.Vector3(mob.pos.x, mob.pos.y + mob.height / 2, mob.pos.z); }

    burst(bubble) {
        const at = this.middle(bubble), { mob } = bubble;
        this.list = this.list.filter(b => b !== bubble);
        this.scene.remove(bubble.mesh);
        mob.bubble = null;
        mob.velocity.set(0, 0, 0);
        mob.body.rotation.z = 0;
        this.onPop(at, bubble.size);
    }

    clear() {
        for (const b of this.list) { this.scene.remove(b.mesh); b.mob.bubble = null; }
        this.list = [];
    }

    update(dt) {
        for (const b of [...this.list]) {
            const { mob } = b;
            if (mob.bubble !== b) continue;         // burst by another one just now
            if (!this.mobs.list.includes(mob)) {
                this.scene.remove(b.mesh);
                this.list = this.list.filter(o => o !== b);
                continue;
            }
            b.age += dt;
            this.float(b, dt);
            if (b.age > b.lasts || this.touches(b)) { this.burst(b); continue; }
            // Blown up quickly, and then it wobbles a little.
            const grown = b.size * Math.min(1, b.age * 3.5), wobble = Math.sin(b.age * 5) * 0.035;
            b.mesh.position.copy(this.middle(b));
            b.mesh.scale.set(grown * (1 + wobble), grown * (1 - wobble), grown * (1 + wobble));
            this.struggle(b, dt);
        }
    }

    float(b, dt) {
        const { pos } = b.mob, lifting = b.age < LIFT;
        const left = b.start + HEIGHT - pos.y;
        pos.y += (lifting ? b.size + 0.7 : Math.min(1.7, left * 0.6) + Math.sin(b.age * 1.7) * 0.25) * dt;
        const c = this.middle(b);
        if (!lifting) {
            pos.x += Math.sin(b.age * 0.31 + b.wind) * 0.7 * dt;
            pos.z += Math.cos(b.age * 0.27 + b.wind) * 0.7 * dt;
            return;
        }
        // While it comes off the ground it makes room for itself next to walls.
        for (const [x, , z] of SIDES) {
            const space = b.size + 0.35;
            const near = [-0.5, 0, 0.5].some(up => this.solid(c.x + x * space, c.y + up * b.size, c.z + z * space));
            const room = !this.solid(c.x - x * (b.mob.half + 0.1), c.y, c.z - z * (b.mob.half + 0.1));
            if (near && room) { pos.x -= x * 1.8 * dt; pos.z -= z * 1.8 * dt; }
        }
    }

    touches(b) {
        const c = this.middle(b), r = b.size * 0.92;
        if (this.wet(c.x, c.y - r * 0.6, c.z)) return true;
        if (!this.world.isLoaded(Math.floor(c.x), Math.floor(c.z))) return true;
        if (this.solid(c.x, c.y + Math.max(r, b.mob.height / 2 + 0.05), c.z)) return true;
        if (b.age < LIFT) return false;
        if (this.solid(c.x, c.y - r, c.z)) return true;
        if ([...SIDES, ...SLANTS].some(([x, y, z]) => this.solid(c.x + x * r, c.y + y * r, c.z + z * r))) return true;
        const other = this.list.find(o => o !== b && o.age > LIFT && this.middle(o).distanceTo(c) < (o.size + b.size) * 0.95);
        if (other) this.burst(other);
        return !!other;
    }

    // Turns around slowly with its legs in the air.
    struggle(b, dt) {
        const { mob } = b;
        mob.mesh.rotation.y += dt * 0.7 * b.spin;
        mob.body.rotation.z = Math.sin(b.age * 2.1) * 0.3;
        mob.onGround = false;
        if (mob.legParts) {
            mob.moving = true;
            mob.still = 0;
            mob.stride += dt * 11;
            mob.pose();
        }
    }
}
