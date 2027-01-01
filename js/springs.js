import { glue } from './entities/bake.js';

const TIME = 0.45;

// The board that jumps up when a spring board goes off. The push itself is given
// by whoever stands on it, see Player and Mob.
export class Springs {
    constructor(scene) {
        this.scene = scene;
        this.list = [];
        this.models = {};
        this.material = new THREE.MeshLambertMaterial({ vertexColors: true });
    }

    model(color) {
        const box = (w, h, d, y, c) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c }));
            mesh.position.y = y;
            return mesh;
        };
        return this.models[color] ||= glue([box(0.88, 0.1, 0.88, 1, color), ...[0.2, 0.4, 0.6, 0.8].map((y, i) => box(i % 2 ? 0.4 : 0.28, 0.05, i % 2 ? 0.4 : 0.28, y, 0xB4BCC6))]);
    }

    pop(x, y, z, color) {
        if (this.list.some(s => s.mesh.position.x === x && s.mesh.position.z === z)) return;
        const mesh = new THREE.Mesh(this.model(color), this.material);
        mesh.position.set(x, y, z);
        this.scene.add(mesh);
        this.list.push({ mesh, time: 0 });
    }

    clear() {
        this.list.forEach(s => this.scene.remove(s.mesh));
        this.list = [];
    }

    update(dt) {
        this.list = this.list.filter(s => {
            s.time += dt;
            const t = s.time / TIME;
            s.mesh.scale.y = 0.34 + 0.9 * Math.max(0, Math.sin(Math.min(1, t * 1.25) * Math.PI)) * (1 - t * 0.4);
            if (t < 1) return true;
            this.scene.remove(s.mesh);
            return false;
        });
    }
}
