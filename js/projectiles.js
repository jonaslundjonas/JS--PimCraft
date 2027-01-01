import { PLAYER } from './config.js';
import { BLOCKS } from './world/blocks.js';
import { bubbleMaterial } from './bubbles.js';

const KINDS = {
    carrot:   { color: 0xFF8C00, size: [0.1, 0.1, 0.45], gravity: 6, life: 3 },
    arrow:    { color: 0x6B4A2E, size: [0.045, 0.045, 0.85], gravity: 2.5, life: 5,
        more: [[0xC4CCD6, [0.09, 0.09, 0.14], [0, 0, 0.46]], [0xF4F4F4, [0.16, 0.02, 0.16], [0, 0, -0.36]], [0xE8203A, [0.02, 0.16, 0.16], [0, 0, -0.36]]] },
    fireball: { color: 0xFF5A00, size: [0.3, 0.3, 0.3], gravity: 0, life: 4 },
    bubble:   { ball: 0.24, gravity: -0.5, life: 1.9 },
    bomb:     { color: 0xD22B2B, size: [0.3, 0.3, 0.3], gravity: 18, life: 2 }
};
const STAYS = 10;                   // seconds an arrow stays in a wall
const FORWARD = new THREE.Vector3(0, 0, 1);

// Everything that flies: the player's carrots and bombs, and the chilis' fire.
export class Projectiles {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.list = [];
        this.stuck = [];
        this.assets = {};
        for (const [name, k] of Object.entries(KINDS)) {
            this.assets[name] = {
                geometry: k.ball ? new THREE.SphereGeometry(k.ball, 16, 12) : new THREE.BoxGeometry(...k.size),
                material: k.ball ? bubbleMaterial() : new THREE.MeshBasicMaterial({ color: k.color }),
                more: (k.more || []).map(([color, size, at]) => ({ geometry: new THREE.BoxGeometry(...size), material: new THREE.MeshBasicMaterial({ color }), at }))
            };
        }
        this.onFire = () => {};         // (kind, position)
        this.onHitMob = () => {};       // (shot, mob, point)
        this.onEnd = () => {};          // (shot, point, block or null)
        this.onWater = () => {};        // (shot, point), when a fireball or bubble gets wet
    }

    fire(kind, from, direction, speed, info) {
        const { geometry, material, more } = this.assets[kind];
        const mesh = new THREE.Mesh(geometry, material);
        for (const part of more) {
            const m = new THREE.Mesh(part.geometry, part.material);
            m.position.set(...part.at);
            mesh.add(m);
        }
        mesh.position.copy(from);
        const velocity = direction.clone().normalize().multiplyScalar(speed);
        this.scene.add(mesh);
        this.list.push({ kind, mesh, velocity, start: from.clone(), life: KINDS[kind].life, ...info });
        this.onFire(kind, from);
    }

    clear() {
        for (const s of [...this.list, ...this.stuck]) this.scene.remove(s.mesh);
        this.list = [];
        this.stuck = [];
    }

    update(dt, mobs, player) {
        const flying = this.list;
        this.list = [];
        for (const shot of flying) {
            if (this.advance(shot, dt, mobs, player)) this.list.push(shot);
            else if (shot.kept) this.stuck.push(shot);
            else this.scene.remove(shot.mesh);
        }
        while (this.stuck.length && (this.stuck.length > 25 || (this.stuck[0].kept -= dt) <= 0)) this.scene.remove(this.stuck.shift().mesh);
    }

    // Returns false when the shot is finished.
    advance(shot, dt, mobs, player) {
        shot.velocity.y -= KINDS[shot.kind].gravity * dt;
        shot.life -= dt;
        const from = shot.mesh.position.clone();
        const distance = shot.velocity.length() * dt;
        const direction = shot.velocity.clone().normalize();
        if (shot.kind === 'fireball' || shot.kind === 'bubble') {
            const water = this.waterAhead(from, direction, distance);
            if (water) { this.onWater(shot, water); return false; }
        }
        const block = this.world.raycast(from, direction, distance);
        const reach = block ? block.distance : distance;

        if (shot.owner === 'player') {
            const hit = mobs.raycast(from, direction, reach, true, shot.kind === 'bubble' ? 1.1 : 0.25);
            if (hit) {
                if (shot.kind !== 'bomb') shot.caught = this.onHitMob(shot, hit.mob, hit.point) === true;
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
            if (block && shot.kind === 'arrow') shot.kept = STAYS;
            this.onEnd(shot, end.clone(), block);
            return false;
        }
        return true;
    }

    waterAhead(from, direction, distance) {
        if (this.world.liquidAt(from.x, from.y, from.z) === 'water') return from;
        const hit = this.world.raycast(from, direction, distance, true);
        return hit && BLOCKS[hit.id].liquid === 'water' ? hit.point : null;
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
