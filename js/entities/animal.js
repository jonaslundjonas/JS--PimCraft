import { MOBS } from '../config.js';
import { Mob } from './mob.js';

const LOOK_AHEAD = 0.9;

// Base for the friendly animals: they stroll, graze, look around, and run when hurt.
export class Animal extends Mob {
    constructor(world, x, y, z, { food, speed = 1.3, legs = null, ...body }) {
        super(world, x, y, z, { health: MOBS.animals[food.animal].health, ...body });
        this.food = food.name;                  // the power-up it leaves behind, or null
        this.friendly = true;
        this.voice = food.animal;
        this.speed = speed;
        this.legParts = [];
        this.headParts = [];
        this.kept = false;                      // placed by the player: never disappears
        this.softness = 0.5;
        this.particleColor = 0xffffff;
        this.plan = 'stand';
        this.planTimer = Math.random() * 3;
        this.panic = 0;
        this.heading = Math.random() * Math.PI * 2;
        this.stride = Math.random() * 6;
        this.mesh.rotation.y = this.heading;
        if (legs) this.addLegs(legs);
    }

    addLegs({ material, size, x, z, top }) {
        const [w, h, d] = size;
        for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            // The leg hangs from a joint at the hip, so it swings from there.
            const hip = new THREE.Group();
            hip.position.set(x * sx, top, z * sz);
            const leg = this.part(typeof material === 'number' ? this.lambert(material) : material, [w, h, d], [0, -h / 2, 0]);
            hip.add(leg);
            this.body.add(hip);
            this.legParts.push(hip);
        }
    }

    // A part that nods along when grazing.
    headPart(...args) {
        const mesh = this.part(...args);
        this.headParts.push({ mesh, y: mesh.position.y, z: mesh.position.z });
        return mesh;
    }

    // Food: walks straight to it, and stands still to eat. Something in the way:
    // it goes around for a moment first.
    seekMeal(dt) {
        if (!this.meal || this.panic > 0) return;
        this.planTimer = 1;
        this.detour = Math.max(0, (this.detour || 0) - dt);
        this.plan = this.eating ? 'graze' : 'walk';
        if (this.eating || !this.detour) this.heading = this.wayToMeal();
    }

    wayToMeal() { return Math.atan2(this.meal.pos.x - this.pos.x, this.meal.pos.z - this.pos.z); }

    think(dt) {
        this.panic = Math.max(0, this.panic - dt);
        this.seekMeal(dt);
        this.planTimer -= dt;
        if (this.planTimer <= 0) {
            this.plan = this.panic > 0 ? 'walk' : ['walk', 'walk', 'stand', 'graze'][Math.floor(Math.random() * 4)];
            this.planTimer = this.panic > 0 ? 0.6 + Math.random() : 2 + Math.random() * 4;
            this.heading += (Math.random() - 0.5) * (this.panic > 0 ? 1.4 : 3);
            if (Math.random() < 0.18) this.mobs.onVoice(this);
        }
        const walking = this.plan === 'walk';
        const speed = walking ? this.speed * (this.panic > 0 ? 3.2 : this.meal ? 1.9 : 1) : 0;
        const ahead = LOOK_AHEAD + this.half;
        if (walking && this.badAhead(Math.sin(this.heading), Math.cos(this.heading), this.meal ? Math.min(ahead, this.flatDistanceTo(this.meal.pos)) : ahead)) {
            this.detour = 0.7;
            this.heading += (this.turnSide ||= Math.random() < 0.5 ? 1 : -1) * dt * 7;
            this.velocity.x = this.velocity.z = 0;
        } else {
            if (Math.random() < dt) this.turnSide = 0;
            if (this.blocked) { this.heading += (Math.random() < 0.5 ? 1 : -1) * (1 + Math.random()); this.blocked = false; this.detour = 0.7; }
            this.velocity.x = Math.sin(this.heading) * speed;
            this.velocity.z = Math.cos(this.heading) * speed;
        }
        let turn = this.heading - this.mesh.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        this.mesh.rotation.y += turn * Math.min(1, dt * 6);
        this.stride += speed * dt * 4.2;
        this.moving = speed > 0;
    }

    get stepHeight() { return 1; }             // walks up one block, but never over a fence
    get steady() { return true; }              // no sliding: think() sets the speed

    pose() {
        const swing = this.moving ? Math.sin(this.stride) * 0.6 : 0;
        this.legParts.forEach((leg, i) => { leg.rotation.x = i === 0 || i === 3 ? swing : -swing; });
        const down = this.plan === 'graze' ? 1 : 0;
        this.nod = (this.nod || 0) + (down - (this.nod || 0)) * 0.08;
        for (const h of this.headParts) {
            h.mesh.position.y = h.y - this.nod * this.height * 0.34;
            h.mesh.position.z = h.z + this.nod * 0.08;
        }
    }

    onHit() {
        this.panic = 5;
        this.plan = 'walk';
        this.planTimer = 1;
        this.heading = Math.atan2(this.velocity.x, this.velocity.z);
        this.mobs.onVoice(this);
    }
}

