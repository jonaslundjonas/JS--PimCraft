const geometry = new THREE.BoxGeometry(0.15, 0.15, 0.15);
const PER_BURST = 5;
const MAX_PARTICLES = 100;

export class Particles {
    constructor(scene) {
        this.scene = scene;
        this.list = [];
        this.materials = new Map();     // one shared material per color
    }

    burst(position, color, { count = PER_BURST, size: big = 1, speed = 4 } = {}) {
        if (!this.materials.has(color)) this.materials.set(color, new THREE.MeshBasicMaterial({ color }));
        const spread = size => (Math.random() - 0.5) * size;
        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geometry, this.materials.get(color));
            mesh.position.copy(position).add(new THREE.Vector3(spread(big * 0.5), spread(big * 0.5), spread(big * 0.5)));
            mesh.scale.setScalar(big);
            this.scene.add(mesh);
            this.list.push({ mesh, big, life: 1, velocity: new THREE.Vector3(spread(speed), Math.random() * speed, spread(speed)) });
        }
        while (this.list.length > MAX_PARTICLES) this.scene.remove(this.list.shift().mesh);
    }

    update(dt) {
        this.list = this.list.filter(p => {
            p.life -= dt * 2;
            if (p.life <= 0) { this.scene.remove(p.mesh); return false; }
            p.velocity.y -= 9.8 * dt;
            p.mesh.position.addScaledVector(p.velocity, dt);
            p.mesh.rotation.x += p.velocity.z * dt;
            p.mesh.rotation.y += p.velocity.x * dt;
            p.mesh.scale.setScalar(p.life * p.big);
            return true;
        });
    }

    clear() {
        this.list.forEach(p => this.scene.remove(p.mesh));
        this.list = [];
    }
}
