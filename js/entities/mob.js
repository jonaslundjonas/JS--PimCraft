import { GRAVITY, MOBS, PLAYER } from '../config.js';
import { AIR, BLOCKS } from '../world/blocks.js';
import { moveBody } from '../world/physics.js';

const LAVA_DEPTH = 24;                  // how far down it looks for lava
const FLAME = [1, 0.5, 0.1];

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
        this.hopSound = 'hop';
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
        this.baked?.forEach(g => g.dispose());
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

    // Looks a little way ahead: is there water or lava, or (for careful walkers) a deep drop?
    badAhead(dx, dz, distance, drop = 3) {
        if (this.lavaUnder(this.pos.x + dx * distance, this.pos.z + dz * distance)) return true;
        const x = Math.floor(this.pos.x + dx * distance), z = Math.floor(this.pos.z + dz * distance);
        const y0 = Math.floor(this.pos.y + 0.1);
        for (let y = y0 + 1; y >= y0 - 3; y--) {
            const id = this.world.get(x, y, z);
            if (id === AIR) continue;
            if (BLOCKS[id].liquid) return !(this.amphibious && BLOCKS[id].liquid === 'water');
            if (BLOCKS[id].solid) return y0 - y - 1 > drop;
        }
        return drop < 4;
    }

    // Would it end up in lava here? Also at the bottom of a deep pit.
    lavaUnder(x, z) {
        const bx = Math.floor(x), bz = Math.floor(z), top = Math.floor(this.pos.y + 1.1);
        for (let y = top; y > top - LAVA_DEPTH; y--) {
            const id = this.world.get(bx, y, bz);
            if (id === AIR) continue;
            if (BLOCKS[id].liquid) return BLOCKS[id].liquid === 'lava';
            if (BLOCKS[id].solid) return false;
        }
        return false;
    }

    // How much of its body hangs over lava, 0 to 5.
    overLava(x, z) {
        const r = this.half + 0.06;
        return this.lavaUnder(x, z) + this.lavaUnder(x + r, z + r) + this.lavaUnder(x + r, z - r) + this.lavaUnder(x - r, z + r) + this.lavaUnder(x - r, z - r);
    }

    // No creature walks or jumps into lava by itself, whatever it was after.
    // Only an enemy that you knock away can land in it.
    keepFromLava(dt) {
        const { pos: p, velocity: v } = this;
        if (this.shoved || (!v.x && !v.z)) return;
        const now = this.overLava(p.x, p.z);
        if (now === 5) return;                                      // in it already: any way out is good
        let stopped = false;
        if (v.x && this.overLava(p.x + v.x * dt, p.z) > now) { v.x = 0; stopped = true; }
        if (v.z && this.overLava(p.x + v.x * dt, p.z + v.z * dt) > now) { v.z = 0; stopped = true; }
        if (stopped && this.steady) this.blocked = true;            // turns around
    }

    // Lava is deadly for all of them. Returns false when it did not survive.
    burn(dt) {
        const r = this.half * 0.7, { x, y, z } = this.pos;
        const hot = [[0, 0], [r, r], [r, -r], [-r, r], [-r, -r]].some(([dx, dz]) => this.world.liquidAt(x + dx, y + 0.06, z + dz) === 'lava');
        this.inLava = hot;
        this.lavaTimer -= dt;
        if (!hot || this.lavaTimer > 0) return true;
        this.lavaTimer = MOBS.lavaKills / 8;
        for (let i = 0; i < 5; i++) {
            this.mobs.sparks?.add(x + (Math.random() - 0.5) * this.hitWidth, y + Math.random() * this.height, z + (Math.random() - 0.5) * this.hitWidth,
                0, 1.5 + Math.random() * 1.5, 0, FLAME, 0.5 + Math.random() * 0.3, { size: 0.3, gravity: -1, drag: 1, flame: true });
        }
        this.mobs.onSound('sizzle', this.pos);
        this.mobs.hurt(this, this.maxHealth / 8);
        return this.health > 0;
    }

    // Land creatures stay out of the water: they turn aside, or wait at the shore.
    // reach: how far this jump goes.
    dryWay(dx, dz, reach) {
        const base = Math.atan2(dx, dz);
        const checks = [0.8];
        for (let d = 1.6; d < reach + this.half; d += 0.9) checks.push(d);
        checks.push(reach + this.half);
        for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.4, -2.4, Math.PI]) {
            const x = Math.sin(base + turn), z = Math.cos(base + turn);
            if (!checks.some(d => this.badAhead(x, z, d, 9))) return [x, z];
        }
        return null;
    }

    hop(dx, dz, speed, up) {
        if (speed) {
            const way = this.dryWay(dx * Math.sign(speed), dz * Math.sign(speed), Math.abs(speed) * 2 * up / GRAVITY);
            if (!way) speed = 0;
            else [dx, dz] = [way[0] * Math.sign(speed), way[1] * Math.sign(speed)];
        }
        const len = Math.hypot(dx, dz) || 1;
        this.velocity.x = dx / len * speed;
        this.velocity.z = dz / len * speed;
        this.velocity.y = this.blocked ? Math.max(up, MOBS.climbJump) : up;
        this.blocked = false;
        this.onGround = false;
        if (this.hopSound) this.mobs.onSound(this.hopSound, this.pos);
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
        if (!this.burn(dt)) return;
        // Mostly under water counts as swimming; wading through a puddle does not.
        // Lava is never for wading.
        const liquid = this.inLava ? 'lava' : this.world.liquidAt(this.pos.x, this.pos.y + this.height * 0.6, this.pos.z);
        if (liquid) this.swim(dt, liquid);
        else {
            this.think(dt, player, time);
            if (this.health <= 0) return;
            this.velocity.y -= GRAVITY * dt;
            if (this.onGround && !this.steady) {
                const drag = Math.exp(-13 * dt);
                this.velocity.x *= drag;
                this.velocity.z *= drag;
            }
        }
        this.keepFromLava(dt);
        const falling = this.velocity.y;
        const wasOnGround = this.onGround;
        const moved = moveBody(this.world, this.pos, this.velocity, this.half, this.height, dt, liquid ? 2.2 : this.stepHeight, liquid ? true : this.onGround);
        if (moved.wallX || moved.wallZ) this.blocked = true;
        this.onGround = moved.ground;
        if (this.onGround) this.shoved = false;
        if (this.onGround && !wasOnGround && falling < -4) this.squash = Math.min(0.35, -falling * 0.03);
        this.animate(dt);
        if (this.onGround) this.standOn(this.world.blockUnder(this.pos), dt);
    }

    get stepHeight() { return 0; }             // creatures that hop do not climb steps
    get steady() { return false; }

    // Fell in: only the head stays above water, and it paddles to the nearest shore.
    // Lava is so thick that few make it.
    swim(dt, liquid) {
        const deep = this.world.liquidAt(this.pos.x, this.pos.y + this.height * 0.68, this.pos.z);
        this.velocity.y += ((deep ? 2 : -0.8) - this.velocity.y) * Math.min(1, dt * 6);
        this.shoreTimer = (this.shoreTimer || 0) - dt;
        if (this.shoreTimer <= 0) {
            this.shoreTimer = 0.7;
            this.shore = null;
            for (let d = 1; d <= 24 && !this.shore; d += 1.5) {
                for (let i = 0; i < 12; i++) {
                    const a = i / 12 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
                    if (this.world.isDry(Math.floor(this.pos.x + x * d), Math.floor(this.pos.z + z * d))) { this.shore = [x, z]; break; }
                }
            }
        }
        const [x, z] = this.shore || [0, 0];
        const [pushX, pushZ] = this.world.currentAt(this.pos.x, this.pos.y + this.height * 0.6, this.pos.z);
        const speed = liquid === 'lava' ? 0.9 : 2.4;
        this.velocity.x = x * speed + pushX * speed / 2;
        this.velocity.z = z * speed + pushZ * speed / 2;
        if (this.shore) {
            this.face(x, z);
            this.heading = Math.atan2(x, z);
            this.plan = 'walk';                 // animals keep going until they are well ashore
            this.planTimer = 1;
        }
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
        if (block.machine?.launch) {
            this.mobs.onSpring(this.pos);
            this.velocity.y = block.machine.launch / Math.sqrt(Math.max(1, this.mass * 0.8));     // heavy ones not quite so high
            this.onGround = false;
        }
    }

    think() {}

    // --- Combat ---
    hitBox() {
        const w = this.hitWidth / 2;
        return new THREE.Box3(
            new THREE.Vector3(this.pos.x - w, this.pos.y, this.pos.z - w),
            new THREE.Vector3(this.pos.x + w, this.pos.y + this.height, this.pos.z + w));
    }

    hitBoxes() { return [this.hitBox()]; }      // big creatures have more than one

    takeHit(damage, direction, push, up) {
        this.health -= damage;
        if (direction) {
            this.velocity.addScaledVector(direction, push / this.mass);
            this.velocity.y = up / this.mass;
            this.onGround = false;
            this.shoved = !this.friendly;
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
