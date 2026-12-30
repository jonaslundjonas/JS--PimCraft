import { GRAVITY, MOBS } from '../config.js';
import { moveBody } from '../world/physics.js';

const geometries = new Map();
function boxGeometry(w, h, d) {
    const key = `${w},${h},${d}`;
    if (!geometries.has(key)) geometries.set(key, new THREE.BoxGeometry(w, h, d));
    return geometries.get(key);
}

// Base class for every creature. A new one only has to build its model,
// choose where to go in think(), and optionally react in onHit() and onDeath().
export class Mob {
    constructor(world, x, y, z, { health, height, hitWidth }) {
        this.world = world;
        this.health = health;
        this.height = height;
        this.hitWidth = hitWidth;
        this.half = 0.3;
        this.mesh = new THREE.Group();
        this.pos = this.mesh.position;          // middle of the feet
        this.pos.set(x, y, z);
        this.velocity = new THREE.Vector3();
        this.onGround = false;
        this.blocked = false;                   // ran into a wall during the last hop
        this.jumpTimer = Math.random();
        this.glow = null;                       // glowstone it is attracted to
        this.glowTimer = 0;
        this.flashTimer = 0;
        this.materials = [];
        this.particleColor = 0xff0000;
    }

    // --- Model helpers ---
    lambert(color) {
        const m = new THREE.MeshLambertMaterial({ color });
        this.materials.push(m);
        return m;
    }

    basic(color) {
        const m = new THREE.MeshBasicMaterial({ color });
        this.materials.push(m);
        return m;
    }

    part(material, [w, h, d], [x, y, z], rotationZ = 0) {
        const mesh = new THREE.Mesh(boxGeometry(w, h, d), material);
        mesh.position.set(x, y, z);
        mesh.rotation.z = rotationZ;
        mesh.castShadow = true;
        this.mesh.add(mesh);
        return mesh;
    }

    dispose() {
        if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
        this.materials.forEach(m => m.dispose());
    }

    // --- Movement helpers ---
    distanceTo(p) { return Math.hypot(p.x - this.pos.x, p.y - this.pos.y, p.z - this.pos.z); }
    flatDistanceTo(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }

    face(dx, dz) { this.mesh.rotation.y = Math.atan2(dx, dz); }

    hop(dx, dz, speed, up) {
        const len = Math.hypot(dx, dz) || 1;
        this.velocity.x = dx / len * speed;
        this.velocity.z = dz / len * speed;
        this.velocity.y = this.blocked ? Math.max(up, MOBS.climbJump) : up;
        this.blocked = false;
        this.onGround = false;
        this.face(dx, dz);
    }

    hopTowards(target, speed, up) {
        this.hop(target.x - this.pos.x, target.z - this.pos.z, speed, up);
    }

    hopRandom(speed, up) {
        const angle = Math.random() * Math.PI * 2;
        this.hop(Math.cos(angle), Math.sin(angle), speed, up);
    }

    lookForGlow(dt, range) {
        this.glowTimer -= dt;
        if (this.glowTimer > 0) return;
        this.glowTimer = 1 + Math.random();
        this.glow = this.world.nearestGlow(this.pos, range);
    }

    // --- Every frame ---
    update(dt, player, time) {
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
            if (this.flashTimer <= 0) this.setFlash(0x000000);
        }
        this.jumpTimer -= dt;
        this.think(dt, player, time);

        this.velocity.y -= GRAVITY * dt;
        if (this.onGround) {
            const drag = Math.exp(-13 * dt);
            this.velocity.x *= drag;
            this.velocity.z *= drag;
        }
        const moved = moveBody(this.world, this.pos, this.velocity, this.half, this.height, dt);
        if (moved.wallX || moved.wallZ) this.blocked = true;
        this.onGround = moved.ground;
    }

    think() {}

    // --- Combat ---
    hitBox() {
        const w = this.hitWidth / 2;
        return new THREE.Box3(
            new THREE.Vector3(this.pos.x - w, this.pos.y, this.pos.z - w),
            new THREE.Vector3(this.pos.x + w, this.pos.y + this.height, this.pos.z + w));
    }

    // Returns true when the hit was fatal.
    hit(direction, push, up) {
        this.health--;
        this.velocity.addScaledVector(direction, push);
        this.velocity.y = up;
        this.onGround = false;
        this.flashTimer = 0.1;
        this.setFlash(0xff0000);
        this.onHit();
        return this.health <= 0;
    }

    onHit() {}
    onDeath() {}

    setFlash(color) {
        for (const m of this.materials) if (m.emissive) m.emissive.setHex(color);
    }
}
