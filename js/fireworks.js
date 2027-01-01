const HEAT = [[1, 0.97, 0.7], [1, 0.9, 0.4], [1, 0.8, 0.24], [1, 0.66, 0.15], [1, 0.5, 0.1], [0.98, 0.34, 0.07], [0.8, 0.2, 0.06]];
const rnd = n => (Math.random() - 0.5) * 2 * n;

// Thousands of dots drawn in one go: for fireworks, which glow, and for flames,
// which cover what is behind them.
export class Sparks {
    constructor(scene, { max = 5000, glow = true } = {}) {
        const MAX = this.max = max;
        this.count = 0;
        this.data = [];
        this.position = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
        this.color = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage);
        this.size = new THREE.BufferAttribute(new Float32Array(MAX), 1).setUsage(THREE.DynamicDrawUsage);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', this.position);
        geometry.setAttribute('color', this.color);
        geometry.setAttribute('size', this.size);
        this.points = new THREE.Points(geometry, new THREE.ShaderMaterial({
            vertexShader: `attribute float size; attribute vec3 color; varying vec3 tint;
                void main() {
                    tint = color;
                    vec4 seen = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * seen;
                    gl_PointSize = clamp(size * ${Math.round(innerHeight * Math.min(devicePixelRatio, 1.5))}.0 / max(0.5, -seen.z), 1.0, 70.0);
                }`,
            fragmentShader: 'varying vec3 tint; void main() { gl_FragColor = vec4(tint, 1.0); }',
            blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: glow, depthWrite: !glow
        }));
        this.points.frustumCulled = false;
        scene.add(this.points);
    }

    // color: [red, green, blue] 0..1
    add(x, y, z, vx, vy, vz, color, life, { gravity = 0, drag = 0, size = 0.3, twinkle = false, flame = false } = {}) {
        if (this.data.length >= this.max) return;
        this.data.push({ x, y, z, vx, vy, vz, color, life, full: life, gravity, drag, size, twinkle, flame });
    }

    clear() { this.data = []; this.write(); }

    update(dt) {
        const { data } = this;
        for (let i = data.length - 1; i >= 0; i--) {
            const s = data[i];
            s.life -= dt;
            if (s.life <= 0) { data[i] = data[data.length - 1]; data.pop(); continue; }
            const slow = Math.exp(-s.drag * dt);
            s.vx *= slow;
            s.vy = s.vy * slow - s.gravity * dt;
            s.vz *= slow;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.z += s.vz * dt;
        }
        this.write();
    }

    write() {
        const { data } = this;
        if (!data.length && !this.count) return;
        data.forEach((s, i) => {
            const left = s.life / s.full;
            // Flames go from yellow to orange to dark red instead of just fading.
            const color = s.flame ? HEAT[Math.min(HEAT.length - 1, Math.floor((1 - left) * HEAT.length))] : s.color;
            const light = (s.flame ? 1 : Math.min(1, left * 1.8)) * (s.twinkle && Math.random() < 0.5 ? 0.15 : 1);
            this.position.setXYZ(i, s.x, s.y, s.z);
            this.color.setXYZ(i, color[0] * light, color[1] * light, color[2] * light);
            this.size.setX(i, s.size * (s.flame ? 0.35 + Math.sin(Math.min(1, (1 - left) * 1.4) * Math.PI) * 0.75 : 0.5 + left * 0.5));
        });
        this.count = data.length;
        this.points.geometry.setDrawRange(0, this.count);
        this.position.needsUpdate = this.color.needsUpdate = this.size.needsUpdate = true;
    }
}

const COLORS = [[1, 0.22, 0.3], [1, 0.75, 0.15], [0.3, 1, 0.4], [0.3, 0.65, 1], [0.85, 0.35, 1], [1, 0.45, 0.8], [0.3, 1, 0.95], [1, 1, 0.85]];
const GOLD = [1, 0.7, 0.25];
const pick = list => list[Math.floor(Math.random() * list.length)];

// A random direction, spread evenly.
function direction() {
    const y = rnd(1), a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    return [Math.cos(a) * r, y, Math.sin(a) * r];
}

// Each shape sends dots from the middle with add(vx, vy, vz, color, life, options).
// right: the direction across your view, so flat pictures face you.
const SHAPES = {
    ball(add, color, other) {
        for (let i = 0; i < 190; i++) { const [x, y, z] = direction(); add(x * 15, y * 15, z * 15, i % 4 ? color : other, 1.7); }
    },
    double(add, color, other) {
        for (let i = 0; i < 130; i++) { const [x, y, z] = direction(); add(x * 18, y * 18, z * 18, color, 1.8); }
        for (let i = 0; i < 80; i++) { const [x, y, z] = direction(); add(x * 8, y * 8, z * 8, other, 1.8, { twinkle: true }); }
    },
    ring(add, color, other) {
        const tilt = rnd(0.8);
        for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; add(Math.cos(a) * 17, Math.sin(a) * 17 * Math.sin(tilt), Math.sin(a) * 17 * Math.cos(tilt), color, 1.7); }
        for (let i = 0; i < 70; i++) { const [x, y, z] = direction(); add(x * 7, y * 7, z * 7, other, 1.5); }
    },
    willow(add) {
        for (let i = 0; i < 200; i++) { const [x, y, z] = direction(), s = 8 + Math.random() * 6; add(x * s, y * s + 3, z * s, GOLD, 2.6 + Math.random(), { gravity: 5, twinkle: i % 2 === 0 }); }
    },
    heart(add, color, other, right) {
        for (let i = 0; i < 130; i++) {
            const t = i / 130 * Math.PI * 2, size = i % 2 ? 1 : 0.94;
            const x = 16 * Math.pow(Math.sin(t), 3) * size;
            const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * size;
            add(right[0] * x, y, right[1] * x, COLORS[0], 2, { gravity: 0.6 });
        }
    },
    star(add, color, other, right) {
        for (let i = 0; i < 150; i++) {
            const t = i / 150 * 10, k = Math.floor(t), f = t - k;
            const corner = n => { const a = n * Math.PI / 5, r = n % 2 ? 7 : 17; return [Math.sin(a) * r, Math.cos(a) * r]; };
            const [a, b] = [corner(k), corner(k + 1)];
            const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
            add(right[0] * x, y, right[1] * x, COLORS[1], 2, { gravity: 0.6, twinkle: true });
        }
    }
};

// Rockets that climb and burst into light. They hurt nobody.
export class Fireworks {
    constructor(world, sparks) {
        this.world = world;
        this.sparks = sparks;
        this.list = [];
        this.last = '';
        this.onLaunch = () => {};       // (position)
        this.onBurst = () => {};        // (position)
    }

    clear() { this.list = []; }

    // look: where the player looks; a rocket always goes mostly up.
    launch(from, look, height = 1) {
        const aim = look.y > 0.35 ? look.clone() : new THREE.Vector3(look.x * 0.5, 1, look.z * 0.5);
        const flat = Math.hypot(look.x, look.z) || 1;
        this.list.push({
            pos: from.clone(), velocity: aim.normalize().multiplyScalar(27 + Math.random() * 5),
            fuse: (1.05 + Math.random() * 0.35) * height, right: [-look.z / flat, look.x / flat]
        });
        this.onLaunch(from);
    }

    update(dt) {
        this.list = this.list.filter(r => {
            r.fuse -= dt;
            const distance = r.velocity.length() * dt;
            const hit = this.world.raycast(r.pos, r.velocity.clone().normalize(), distance + 0.3);
            if (r.fuse <= 0 || hit) { this.burst(r.pos, r.right); return false; }
            r.pos.addScaledVector(r.velocity, dt);
            for (let i = 0; i < 3; i++) this.sparks.add(r.pos.x, r.pos.y, r.pos.z, rnd(1.2), -4 + rnd(1), rnd(1.2), GOLD, 0.45, { size: 0.09, drag: 1 });
            return true;
        });
    }

    burst(at, right = [1, 0]) {
        let name;
        do name = pick(Object.keys(SHAPES)); while (name === this.last);
        this.last = name;
        const color = pick(COLORS), other = pick(COLORS);
        const add = (vx, vy, vz, c, life, options = {}) => this.sparks.add(at.x, at.y, at.z, vx, vy, vz, c, life * (0.85 + Math.random() * 0.3), { drag: 1.25, gravity: 1.6, size: 0.46, ...options });
        for (let i = 0; i < 12; i++) add(rnd(3), rnd(3), rnd(3), [1, 1, 1], 0.25, { size: 1.6 });      // the flash
        SHAPES[name](add, color, other, right);
        this.onBurst(at);
    }
}
