const FLOCKS = 5;
const AREA = 190;               // flocks that get left behind turn up on the other side
const COLORS = [0xFFFFFF, 0x2B2B33, 0x7A5236, 0xE8EEF5, 0x4F86C6];

const NEW_BIRD = [60, 120];     // seconds before another one takes the place of a lost bird
const CATCH_UP = 8;             // how much faster it flies to get back to its flock

// One bird. It has what the weapons and bubbles expect of a creature, but it is
// drawn together with all the others.
class Bird {
    constructor(flock, side, back, color) {
        Object.assign(this, { flock, side, back, color });
        this.bird = true;
        this.friendly = true;
        this.particleColor = color;
        this.phase = Math.random() * 6;
        this.bob = Math.random() * 6;
        this.pos = new THREE.Vector3();
        this.velocity = new THREE.Vector3();
        this.mesh = { rotation: { y: 0 } };
        this.body = { rotation: { z: 0 } };
        this.height = 0.3;
        this.hitWidth = 1.2;
        this.half = 0.2;
        this.health = 1;
        this.bubble = null;
        this.away = true;               // not in its place yet
        this.gone = 0;                  // seconds until a new one comes
        this.falling = false;
        this.visible = false;
    }

    // grow: small and quick, so a soap bubble only has to come close.
    hitBoxes(grow = 0) {
        if (!this.visible || this.falling) return [];
        const r = 0.65 + grow, { x, y, z } = this.pos;
        return [new THREE.Box3(new THREE.Vector3(x - r, y - 0.3 - grow, z - r), new THREE.Vector3(x + r, y + 0.65 + grow, z + r))];
    }

    hit(direction) {
        this.falling = true;
        this.velocity.set(direction ? direction.x * 3 : 0, 1.5, direction ? direction.z * 3 : 0);
        this.flock.scared = 6;
    }
}

// Small flocks in the sky. They sleep at night.
export class Birds {
    constructor(scene, world) {
        this.world = world;
        this.time = 0;
        this.onHit = () => {};          // (bird)
        this.onFallen = () => {};       // (bird), when it reaches the ground
        this.birds = [];
        this.flocks = Array.from({ length: FLOCKS }, () => ({
            x: Math.random() * AREA, z: Math.random() * AREA, high: 12 + Math.random() * 14, scared: 0,
            heading: Math.random() * Math.PI * 2, speed: 4 + Math.random() * 3, y: 40
        }));
        this.flocks.forEach((flock, f) => {
            const size = 4 + Math.floor(Math.random() * 5);
            for (let i = 0; i < size; i++) {
                // A loose V behind the first bird.
                const side = i % 2 ? 1 : -1, row = Math.ceil(i / 2);
                this.birds.push(new Bird(flock, side * row * 1.7, row * 1.8, COLORS[f % COLORS.length]));
            }
        });
        const box = new THREE.BoxGeometry(1, 1, 1);
        const wing = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0);       // turns at the shoulder
        const make = (geometry, count) => {
            const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
            mesh.frustumCulled = false;
            scene.add(mesh);
            return mesh;
        };
        this.bodies = make(box, this.birds.length * 2);
        this.wings = make(wing, this.birds.length * 2);
        this.birds.forEach((b, i) => {
            const color = new THREE.Color(b.color);
            this.bodies.setColorAt(i * 2, color);
            this.bodies.setColorAt(i * 2 + 1, new THREE.Color(0xF2A51F));
            this.wings.setColorAt(i * 2, color);
            this.wings.setColorAt(i * 2 + 1, color);
        });
        this.home = new THREE.Vector3();
        this.meal = new THREE.Vector3();
        this.root = new THREE.Object3D();
        this.root.rotation.order = 'YXZ';
        this.limb = new THREE.Object3D();
        this.matrix = new THREE.Matrix4();
    }

    update(dt, eye, night, hidden) {
        this.time += dt;
        const awake = night < 0.75 && !hidden;
        // One in a bubble or falling down stays in sight when the others go to sleep.
        for (const b of this.birds) b.visible = !b.gone && (awake || !!b.bubble || b.falling);
        this.bodies.visible = this.wings.visible = this.birds.some(b => b.visible);
        if (!this.bodies.visible) return;
        const wrap = v => ((v % AREA) + AREA) % AREA - AREA / 2;

        for (const f of this.flocks) {
            f.heading += Math.sin(this.time * 0.13 + f.high) * dt * 0.16;
            // A shot makes all of them hurry away, and up.
            f.scared = Math.max(0, f.scared - dt);
            const speed = f.speed + (f.scared ? 5 : 0);
            f.x += Math.sin(f.heading) * speed * dt;
            f.z += Math.cos(f.heading) * speed * dt;
            f.px = eye.x + wrap(f.x - eye.x);
            f.pz = eye.z + wrap(f.z - eye.z);
            const ground = this.world.terrain.surface(Math.floor(f.px), Math.floor(f.pz));
            f.y += (ground + f.high + (f.scared ? 9 : 0) - f.y) * Math.min(1, dt * 0.5);
        }
        const put = (mesh, index, x, y, z, w, h, d, tilt = 0) => {
            const { limb } = this;
            limb.position.set(x, y, z);
            limb.rotation.set(0, 0, tilt);
            limb.scale.set(w, h, d);
            limb.updateMatrix();
            mesh.setMatrixAt(index, this.matrix.multiplyMatrices(this.root.matrix, limb.matrix));
        };
        this.birds.forEach((b, i) => {
            const f = b.flock, sin = Math.sin(f.heading), cos = Math.cos(f.heading);
            const home = this.home.set(
                f.px + cos * b.side - sin * b.back, f.y + Math.sin(this.time * 0.8 + b.bob) * 0.7, f.pz - sin * b.side - cos * b.back);
            this.move(b, home, dt, eye);
            this.root.position.set(b.pos.x, b.pos.y + 0.15, b.pos.z);
            this.root.rotation.set(b.eating ? Math.abs(Math.sin(this.time * 8)) * 0.7 : 0, b.mesh.rotation.y, b.body.rotation.z);
            this.root.scale.setScalar(b.visible ? 1 : 0);
            this.root.updateMatrix();
            // Flaps for a while, then glides.
            const effort = Math.max(0, Math.sin(this.time * 0.5 + b.phase) + 0.45);
            const flap = b.falling ? 1.1 : b.eating ? -1.15 : b.bubble ? Math.sin(this.time * 15 + b.phase) * 0.6
                : Math.sin(this.time * 11 + b.phase) * 0.75 * Math.min(1, b.away ? 1 : effort) + 0.12;
            put(this.bodies, i * 2, 0, 0, 0, 0.2, 0.2, 0.62);
            put(this.bodies, i * 2 + 1, 0, 0.03, 0.38, 0.08, 0.07, 0.14);
            put(this.wings, i * 2, 0.08, 0.05, 0.03, 0.72, 0.05, 0.28, flap);
            put(this.wings, i * 2 + 1, -0.08, 0.05, 0.03, 0.72, 0.05, 0.28, Math.PI - flap);
        });
        this.bodies.instanceMatrix.needsUpdate = this.wings.instanceMatrix.needsUpdate = true;
    }

    // home: its place in the flock.
    move(b, home, dt, eye) {
        if (b.bubble) { b.away = true; return; }        // the bubble carries it
        if (b.gone) {
            b.gone = Math.max(0, b.gone - dt);
            if (b.gone) return;
            // The new one comes from far behind and catches up.
            b.pos.set(home.x - Math.sin(b.flock.heading) * 60, home.y + 6, home.z - Math.cos(b.flock.heading) * 60);
            b.away = b.visible = true;
        }
        if (b.falling) { this.fall(b, dt); return; }
        if (b.meal) {                                   // comes down to eat; see feeding.js
            b.away = true;
            const { x, y, z } = b.meal.pos, far = Math.hypot(x - b.pos.x, y - b.pos.y, z - b.pos.z);
            b.body.rotation.z = 0;
            if (far > 0.4) {
                b.mesh.rotation.y = Math.atan2(x - b.pos.x, z - b.pos.z);
                b.pos.lerp(this.meal.set(x, y, z), Math.min(1, Math.min(13, 2 + far * 1.5) * dt / far));
            }
            return;
        }
        const left = b.pos.distanceTo(home), step = (b.flock.speed + CATCH_UP) * dt;
        // Left behind: it flies off the same way, and joins them once it is out of sight.
        if (b.away && left > 90 && b.visible && b.pos.distanceTo(eye) < 75) {
            b.mesh.rotation.y = b.flock.heading;
            b.body.rotation.z = 0;
            b.pos.x += Math.sin(b.flock.heading) * step;
            b.pos.z += Math.cos(b.flock.heading) * step;
            b.pos.y += (home.y - b.pos.y) * Math.min(1, dt * 0.4);
            return;
        }
        // In its place, or the whole flock turned up on the other side.
        if (!b.away || left < step * 1.5 || left > 90) {
            b.away = false;
            b.pos.copy(home);
            b.mesh.rotation.y = b.flock.heading;
            b.body.rotation.z = 0;
            return;
        }
        b.mesh.rotation.y = Math.atan2(home.x - b.pos.x, home.z - b.pos.z);
        b.body.rotation.z = 0;
        b.pos.lerp(home, step / left);
    }

    fall(b, dt) {
        b.velocity.y -= 16 * dt;
        b.pos.addScaledVector(b.velocity, dt);
        b.mesh.rotation.y += dt * 9;
        b.body.rotation.z += dt * 7;
        const x = Math.floor(b.pos.x), y = Math.floor(b.pos.y), z = Math.floor(b.pos.z);
        const { world } = this;
        const down = world.isLoaded(x, z) ? world.isSolid(x, y, z) || world.liquidAt(b.pos.x, b.pos.y, b.pos.z) : b.pos.y < world.terrain.surface(x, z);
        if (!down && b.pos.y > -60) return;
        b.falling = b.visible = false;
        b.body.rotation.z = 0;
        b.gone = NEW_BIRD[0] + Math.random() * (NEW_BIRD[1] - NEW_BIRD[0]);
        b.pos.y = y + 1.1;
        this.onFallen(b);
    }

    strike(bird, direction) {
        bird.hit(direction);
        this.onHit(bird);
    }
}
