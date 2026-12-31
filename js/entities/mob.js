import { GRAVITY, MOBS, PLAYER } from '../config.js';
import { moveBody } from '../world/physics.js';

const geometries = new Map();
function boxGeometry(w, h, d) {
    const key = `${w},${h},${d}`;
    if (!geometries.has(key)) {
        // Darker towards the bottom, which gives plain boxes some shape.
        const geometry = new THREE.BoxGeometry(w, h, d);
        const { position, normal } = geometry.attributes;
        const shades = [];
        for (let i = 0; i < position.count; i++) {
            const s = normal.getY(i) < 0 ? 0.62 : position.getY(i) > 0 ? 1 : 0.76;
            shades.push(s, s, s);
        }
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
        geometries.set(key, geometry);
    }
    return geometries.get(key);
}

// Base class for every creature. A new one only has to build its model,
// choose where to go in think(), and optionally react in onHit() and onDeath().
export class Mob {
    constructor(world, x, y, z, { health, height, hitWidth, half = 0.3, mass = 1 }) {
        this.world = world;
        this.health = health;
        this.maxHealth = health;
        this.mobs = null;                       // the group it lives in, set when it spawns
        this.height = height;
        this.hitWidth = hitWidth;
        this.half = half;                       // half the body width, for collision
        this.mass = mass;                       // heavier is harder to push
        this.lavaTimer = 0;
        this.mesh = new THREE.Group();
        this.body = new THREE.Group();          // holds the parts; stretches when jumping
        this.mesh.add(this.body);
        this.softness = 1;                      // how much it stretches and squashes
        this.squash = 0;
        this.blinkers = [];                     // eyes that close now and then
        this.blinkTimer = Math.random() * 4;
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
        const m = new THREE.MeshLambertMaterial({ color, vertexColors: true });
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
        mesh.receiveShadow = false;
        this.body.add(mesh);
        return mesh;
    }

    dispose() {
        if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
        this.materials.forEach(m => m.dispose());
    }

    // --- Movement helpers ---
    // Hurts the player on contact.
    touch(player, damage) {
        const reach = this.half + PLAYER.radius + 0.5;
        const sameLevel = this.pos.y < player.pos.y + PLAYER.height && this.pos.y + this.height > player.pos.y - 0.2;
        if (sameLevel && this.flatDistanceTo(player.pos) < reach) player.damage(damage, this.pos);
    }

    // True when no block is in the way.
    canSee(player) {
        const from = new THREE.Vector3(this.pos.x, this.pos.y + this.height * 0.8, this.pos.z);
        const to = player.eye.sub(from);
        const distance = to.length();
        return !this.world.raycast(from, to.normalize(), distance);
    }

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

    lookForGlow(dt, range, every = 1) {
        this.glowTimer -= dt;
        if (this.glowTimer > 0) return;
        this.glowTimer = every * (1 + Math.random());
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

        const liquid = this.world.liquidAt(this.pos.x, this.pos.y + 0.35, this.pos.z);
        if (liquid) {
            // Swims to the surface, and can hop out from there.
            this.velocity.y += (3 - this.velocity.y) * Math.min(1, dt * 6) + GRAVITY * dt;
            this.onGround = true;
            this.lavaTimer -= dt;
            if (liquid === 'lava' && this.lavaTimer <= 0) {
                this.lavaTimer = 0.5;
                this.mobs.hurt(this, 1);
                if (this.health <= 0) return;
            }
        }
        this.velocity.y -= GRAVITY * dt;
        if (this.onGround) {
            const drag = Math.exp(-13 * dt);
            this.velocity.x *= drag;
            this.velocity.z *= drag;
        }
        const falling = this.velocity.y;
        const wasOnGround = this.onGround;
        const moved = moveBody(this.world, this.pos, this.velocity, this.half, this.height, dt);
        if (moved.wallX || moved.wallZ) this.blocked = true;
        this.onGround = moved.ground || liquid !== null;
        if (this.onGround && !wasOnGround && falling < -4) this.squash = Math.min(0.35, -falling * 0.03);
        this.animate(dt);
        if (this.onGround) this.standOn(this.world.blockUnder(this.pos), dt);
    }

    animate(dt) {
        this.squash *= Math.exp(-9 * dt);
        const air = this.onGround ? 0 : Math.max(-0.08, Math.min(0.16, this.velocity.y * 0.018));
        const tall = 1 + (air - this.squash) * this.softness;
        this.body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));

        this.blinkTimer -= dt;
        if (this.blinkTimer < -0.12) this.blinkTimer = 2 + Math.random() * 4;
        if (this.pose) this.pose();
        for (const eye of this.blinkers) eye.scale.y = this.blinkTimer < 0 ? 0.12 : 1;
    }

    standOn(block, dt) {
        if (!block) return;
        if (block.bouncy) { this.velocity.y = 12; this.onGround = false; }
    }

    think() {}

    // --- Combat ---
    hitBox() {
        const w = this.hitWidth / 2;
        return new THREE.Box3(
            new THREE.Vector3(this.pos.x - w, this.pos.y, this.pos.z - w),
            new THREE.Vector3(this.pos.x + w, this.pos.y + this.height, this.pos.z + w));
    }

    takeHit(damage, direction, push, up) {
        this.health -= damage;
        if (direction) {
            this.velocity.addScaledVector(direction, push / this.mass);
            this.velocity.y = up / this.mass;
            this.onGround = false;
        }
        this.flashTimer = 0.1;
        this.setFlash(0xff0000);
        this.onHit();
    }

    onHit() {}
    onDeath() {}                                // (player)

    setFlash(color) {
        for (const m of this.materials) if (m.emissive) m.emissive.setHex(color);
    }
}
