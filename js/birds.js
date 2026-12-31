const FLOCKS = 5;
const AREA = 190;               // flocks that get left behind turn up on the other side
const COLORS = [0xFFFFFF, 0x2B2B33, 0x7A5236, 0xE8EEF5, 0x4F86C6];

// Small flocks high up. They are scenery: nothing can hit them, and they sleep at night.
export class Birds {
    constructor(scene, world) {
        this.world = world;
        this.time = 0;
        this.onCall = () => {};         // (position)
        this.callTimer = 6;
        this.birds = [];
        this.flocks = Array.from({ length: FLOCKS }, () => ({
            x: Math.random() * AREA, z: Math.random() * AREA, high: 20 + Math.random() * 16,
            heading: Math.random() * Math.PI * 2, speed: 4 + Math.random() * 3, y: 40
        }));
        this.flocks.forEach((flock, f) => {
            const size = 4 + Math.floor(Math.random() * 5);
            for (let i = 0; i < size; i++) {
                // A loose V behind the first bird.
                const side = i % 2 ? 1 : -1, row = Math.ceil(i / 2);
                this.birds.push({ flock, side: side * row * 1.7, back: row * 1.8, phase: Math.random() * 6, bob: Math.random() * 6, color: COLORS[f % COLORS.length] });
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
        this.root = new THREE.Object3D();
        this.limb = new THREE.Object3D();
        this.matrix = new THREE.Matrix4();
    }

    update(dt, eye, night, hidden) {
        this.time += dt;
        const visible = night < 0.75 && !hidden;
        this.bodies.visible = this.wings.visible = visible;
        if (!visible) return;
        const wrap = v => ((v % AREA) + AREA) % AREA - AREA / 2;

        for (const f of this.flocks) {
            f.heading += Math.sin(this.time * 0.13 + f.high) * dt * 0.16;
            f.x += Math.sin(f.heading) * f.speed * dt;
            f.z += Math.cos(f.heading) * f.speed * dt;
            f.px = eye.x + wrap(f.x - eye.x);
            f.pz = eye.z + wrap(f.z - eye.z);
            const ground = this.world.terrain.surface(Math.floor(f.px), Math.floor(f.pz));
            f.y += (ground + f.high - f.y) * Math.min(1, dt * 0.5);
        }
        this.callTimer -= dt;
        if (this.callTimer <= 0) {
            this.callTimer = 5 + Math.random() * 12;
            const f = this.flocks[Math.floor(Math.random() * FLOCKS)];
            this.onCall({ x: f.px, y: f.y, z: f.pz });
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
            this.root.position.set(
                f.px + cos * b.side - sin * b.back, f.y + Math.sin(this.time * 0.8 + b.bob) * 0.7, f.pz - sin * b.side - cos * b.back);
            this.root.rotation.y = f.heading;
            this.root.updateMatrix();
            // Flaps for a while, then glides.
            const effort = Math.max(0, Math.sin(this.time * 0.5 + b.phase) + 0.45);
            const flap = Math.sin(this.time * 11 + b.phase) * 0.75 * Math.min(1, effort) + 0.12;
            put(this.bodies, i * 2, 0, 0, 0, 0.2, 0.2, 0.62);
            put(this.bodies, i * 2 + 1, 0, 0.03, 0.38, 0.08, 0.07, 0.14);
            put(this.wings, i * 2, 0.08, 0.05, 0.03, 0.72, 0.05, 0.28, flap);
            put(this.wings, i * 2 + 1, -0.08, 0.05, 0.03, 0.72, 0.05, 0.28, Math.PI - flap);
        });
        this.bodies.instanceMatrix.needsUpdate = this.wings.instanceMatrix.needsUpdate = true;
    }
}
