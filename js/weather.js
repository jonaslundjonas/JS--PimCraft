import { SEASONS } from './world/seasons.js';

const AREA = 36;                // width of the piece of sky around you
const TALL = 18;

// What the season lets fall: snow, leaves or blossom. It stops at roofs and ground.
export class Weather {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.time = 0;
        this.points = null;
    }

    setSeason(name) {
        if (this.points) {
            this.scene.remove(this.points);
            this.points.geometry.dispose();
            this.points.material.dispose();
            this.points = null;
        }
        this.kind = SEASONS[name].weather;
        if (!this.kind) return;
        const { count, color, size } = this.kind;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
        this.points = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.9 }));
        this.points.frustumCulled = false;
        this.flakes = Array.from({ length: count }, () => ({ x: 0, y: -1e6, z: 0, floor: 0, phase: Math.random() * 6 }));
        this.scene.add(this.points);
        this.fresh = true;
    }

    update(dt, eye, hidden, light) {
        if (!this.points) return;
        this.points.visible = !hidden;
        if (hidden) return;
        this.time += dt;
        const { fall, sway } = this.kind;
        const position = this.points.geometry.attributes.position;
        this.points.material.color.setHex(this.kind.color).multiplyScalar(0.3 + 0.7 * light);
        this.flakes.forEach((f, i) => {
            f.y -= fall * dt * (0.8 + (i % 5) * 0.1);
            const far = Math.abs(f.x - eye.x) > AREA / 2 || Math.abs(f.z - eye.z) > AREA / 2;
            if (f.y < f.floor || f.y < eye.y - TALL || far) {
                f.x = eye.x + (Math.random() - 0.5) * AREA;
                f.z = eye.z + (Math.random() - 0.5) * AREA;
                f.y = eye.y + (this.fresh ? Math.random() * TALL - 4 : TALL * (0.35 + Math.random() * 0.4));
                f.floor = this.world.topOf(Math.floor(f.x), Math.floor(f.z));
                if (f.y < f.floor) f.y = f.floor + Math.random() * 3;
            }
            position.setXYZ(i, f.x + Math.sin(this.time * sway + f.phase) * 0.5, f.y, f.z + Math.cos(this.time * sway * 0.8 + f.phase) * 0.4);
        });
        this.fresh = false;
        position.needsUpdate = true;
    }
}
