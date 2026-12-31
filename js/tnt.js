import { GRAVITY } from './config.js';
import { AIR, BLOCKS } from './world/blocks.js';
import { moveBody } from './world/physics.js';

// Lit TNT: it falls, blinks and goes off. TNT that is hit by an explosion is lit too.
export class Tnt {
    constructor(scene, world, textures) {
        this.scene = scene;
        this.world = world;
        this.list = [];
        this.onLight = () => {};        // (position)
        this.onExplode = () => {};      // (position, power)
        this.models = {};
        for (const block of BLOCKS) if (block && block.blast) this.models[block.id] = buildModel(block, textures);
        this.white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    }

    get active() { return this.list.length > 0; }

    clear() {
        this.list.forEach(t => this.scene.remove(t.mesh));
        this.list = [];
    }

    light(x, y, z, fuse = 2.6) {
        const id = this.world.get(x, y, z);
        if (id === AIR || !BLOCKS[id].blast) return false;
        this.world.set(x, y, z, AIR);
        const { geometry, material } = this.models[id];
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x + 0.5, y, z + 0.5);
        mesh.castShadow = true;
        this.scene.add(mesh);
        this.list.push({ mesh, material, fuse, power: BLOCKS[id].blast, velocity: new THREE.Vector3(0, 2.5, 0) });
        this.onLight(mesh.position);
        return true;
    }

    // At most one explosion a frame, so a long chain never freezes the game.
    update(dt) {
        let exploded = false;
        for (const t of [...this.list]) {
            t.fuse -= dt;
            t.velocity.y -= GRAVITY * dt;
            moveBody(this.world, t.mesh.position, t.velocity, 0.45, 0.95, dt);
            const blink = Math.floor(Math.max(0, t.fuse) * (t.fuse < 0.8 ? 12 : 5)) % 2 === 1;
            t.mesh.material = blink ? this.white : t.material;
            t.mesh.scale.setScalar(t.fuse < 0.3 ? 1.15 - t.fuse * 0.5 : 1);
            if (t.fuse > 0 || exploded) continue;
            exploded = true;
            this.scene.remove(t.mesh);
            this.list = this.list.filter(other => other !== t);
            this.onExplode(t.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), t.power);
        }
    }
}

function buildModel(block, textures) {
    const geometry = new THREE.BoxGeometry(0.98, 0.98, 0.98).translate(0, 0.49, 0);
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
        const t = textures.uv[block.faces[Math.floor(i / 4)]];
        uv.setXY(i, uv.getX(i) ? t.u1 : t.u0, uv.getY(i) ? t.v1 : t.v0);
    }
    const map = textures.materials.opaque.map;
    return { geometry, material: new THREE.MeshLambertMaterial({ map }) };
}
