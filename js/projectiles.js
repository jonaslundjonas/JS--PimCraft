import { PLAYER } from './config.js';

const KINDS = {
    carrot:   { color: 0xFF8C00, size: [0.1, 0.1, 0.45], gravity: 6, life: 3 },
    fireball: { color: 0xFF5A00, size: [0.3, 0.3, 0.3], gravity: 0, life: 4 },
    bomb:     { color: 0xD22B2B, size: [0.3, 0.3, 0.3], gravity: 18, life: 2 }
};
const FORWARD = new THREE.Vector3(0, 0, 1);

// Everything that flies: the player's carrots and bombs, and the chilis' fire.
export class Projectiles {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.list = [];
        this.assets = {};
        for (const [name, k] of Object.entries(KINDS)) {
            this.assets[name] = {
                geometry: new THREE.BoxGeometry(...k.size),
                material: new THREE.MeshBasicMaterial({ color: k.color })
            };
        }
        this.onFire = () => {};         // (kind, position)
        this.onHitMob = () => {};       // (shot, mob, point)
        this.onEnd = () => {};          // (shot, point, block or null)
    }

    fire(kind, from, direction, speed, info) {
        const { geometry, material } = this.assets[kind];
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(from);
        const velocity = direction.clone().normalize().multiplyScalar(speed);
        this.scene.add(mesh);
        this.list.push({ kind, mesh, velocity, life: KINDS[kind].life, ...info });
        this.onFire(kind, from);
    }

    clear() {
        this.list.forEach(s => this.scene.remove(s.mesh));
        this.list = [];
    }

    update(dt, mobs, player) {
        const flying = this.list;
        this.list = [];
        for (const shot of flying) {
            if (this.advance(shot, dt, mobs, player)) this.list.push(shot);
            else this.scene.remove(shot.mesh);
        }
    }

    // Returns false when the shot is finished.
    advance(shot, dt, mobs, player) {
        shot.velocity.y -= KINDS[shot.kind].gravity * dt;
        shot.life -= dt;
        const from = shot.mesh.position.clone();
        const distance = shot.velocity.length() * dt;
        const direction = shot.velocity.clone().normalize();
        const block = this.world.raycast(from, direction, distance);
        const reach = block ? block.distance : distance;

        if (shot.owner === 'player') {
            const hit = mobs.raycast(from, direction, reach);
            if (hit) {
                if (shot.kind !== 'bomb') this.onHitMob(shot, hit.mob, hit.point);
                this.onEnd(shot, hit.point, null);
                return false;
            }
        } else if (this.hitsPlayer(from, direction, reach, player)) {
            player.damage(shot.damage, from);
            this.onEnd(shot, from, null);
            return false;
        }

        const end = from.addScaledVector(direction, Math.max(0, reach - (block ? 0.05 : 0)));
        shot.mesh.position.copy(end);
        shot.mesh.quaternion.setFromUnitVectors(FORWARD, direction);
        if (block || shot.life <= 0) {
            this.onEnd(shot, end.clone(), block);
            return false;
        }
        return true;
    }

    hitsPlayer(from, direction, reach, player) {
        const r = PLAYER.radius + 0.15, p = player.pos;
        const box = new THREE.Box3(
            new THREE.Vector3(p.x - r, p.y, p.z - r), new THREE.Vector3(p.x + r, p.y + PLAYER.height, p.z + r));
        if (box.containsPoint(from)) return true;
        const point = new THREE.Ray(from, direction).intersectBox(box, new THREE.Vector3());
        return !!point && point.distanceTo(from) <= reach;
    }
}
