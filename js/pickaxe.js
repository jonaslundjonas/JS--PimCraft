const REST = { x: 0.5, y: -0.4, z: -0.8, ry: -0.2, rz: 0.2 };

export class Pickaxe {
    constructor(camera) {
        this.group = new THREE.Group();
        camera.add(this.group);
        const wood = new THREE.MeshLambertMaterial({ color: 0x5C4033 });
        const metal = new THREE.MeshLambertMaterial({ color: 0x888888 });
        const part = (material, w, h, d, x, y) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.position.set(x, y, 0);
            this.group.add(mesh);
        };
        part(wood, 0.04, 0.6, 0.04, 0, 0);
        part(metal, 0.4, 0.08, 0.08, 0, 0.3);
        part(metal, 0.06, 0.06, 0.08, 0.2, 0.25);
        part(metal, 0.06, 0.06, 0.08, -0.2, 0.25);
        this.swinging = false;
        this.timer = 0;
        this.pose(0);
    }

    swing() { this.swinging = true; }

    update(dt, keepSwinging) {
        if (!this.swinging) return;
        this.timer += dt * 25;
        if (this.timer > Math.PI) {
            this.timer = 0;
            this.swinging = keepSwinging;
        }
        this.pose(Math.sin(this.timer));
    }

    pose(s) {
        this.group.position.set(REST.x, REST.y - s * 0.2, REST.z - s * 0.4);
        this.group.rotation.set(-s * 1.5, REST.ry + s * 0.5, REST.rz);
    }
}
