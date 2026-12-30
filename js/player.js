import { PLAYER, GRAVITY, VOID_Y } from './config.js';
import { boxHitsWorld, moveBody } from './world/physics.js';

export class Player {
    constructor(scene, camera, world) {
        this.world = world;
        this.pos = new THREE.Vector3();         // middle of the feet
        this.velocity = new THREE.Vector3();
        this.pitchObject = new THREE.Object3D();
        this.pitchObject.add(camera);
        this.yawObject = new THREE.Object3D();
        this.yawObject.add(this.pitchObject);
        scene.add(this.yawObject);

        this.health = PLAYER.maxHealth;
        this.flying = false;
        this.onGround = false;
        this.hurtTimer = 0;
        this.stepOffset = 0;                    // smooths the camera when stepping up
        this.onHealth = () => {};               // ('hurt' | 'heal' | 'reset')
        this.onDeath = () => {};
        this.onFlying = () => {};
    }

    get eye() {
        return new THREE.Vector3(this.pos.x, this.pos.y + PLAYER.eyeHeight, this.pos.z);
    }

    get lookDirection() {
        return new THREE.Vector3(0, 0, -1).applyEuler(
            new THREE.Euler(this.pitchObject.rotation.x, this.yawObject.rotation.y, 0, 'YXZ'));
    }

    // --- Placement ---
    respawn() {
        this.pos.copy(this.world.findSpawn());
        this.velocity.set(0, 0, 0);
        this.setLook(0, 0);
        this.syncCamera();
    }

    reset() {
        this.setFlying(false);
        this.health = PLAYER.maxHealth;
        this.hurtTimer = 0;
        this.onHealth('reset');
        this.respawn();
    }

    setLook(yaw, pitch) {
        this.yawObject.rotation.y = yaw;
        this.pitchObject.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch));
    }

    // Moves up out of any blocks the player ended up inside.
    unstick() {
        for (let i = 0; i < 256; i++) {
            if (!boxHitsWorld(this.world, this.pos.x, this.pos.y, this.pos.z, PLAYER.radius, PLAYER.height)) break;
            this.pos.y = Math.floor(this.pos.y) + 1;
        }
        this.syncCamera();
    }

    setFlying(flying) {
        this.flying = flying;
        this.velocity.y = 0;
        this.onFlying(flying);
    }

    // --- Health: everything that hurts or heals goes through these two ---
    damage(amount, from = null) {
        if (this.hurtTimer > 0 || this.health <= 0) return;
        this.hurtTimer = PLAYER.hurtCooldown;
        this.health = Math.max(0, this.health - amount);
        if (from) {
            const dx = this.pos.x - from.x, dz = this.pos.z - from.z;
            const len = Math.hypot(dx, dz) || 1;
            this.velocity.x += dx / len * 8;
            this.velocity.z += dz / len * 8;
            this.velocity.y = 5;
        }
        this.onHealth('hurt');
        if (this.health <= 0) this.onDeath();
    }

    heal(amount) {
        this.health = Math.min(PLAYER.maxHealth, this.health + amount);
        this.onHealth('heal');
    }

    // --- Every frame ---
    update(dt, input) {
        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        this.setLook(this.yawObject.rotation.y - input.lookX, this.pitchObject.rotation.x - input.lookY);
        input.lookX = input.lookY = 0;

        let forward = input.forward, right = input.right;
        const len = Math.hypot(forward, right);
        if (len > 0) { forward /= len; right /= len; }
        const speed = this.flying ? PLAYER.flySpeed : input.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
        const yaw = this.yawObject.rotation.y;
        const sin = Math.sin(yaw), cos = Math.cos(yaw);
        const wishX = (right * cos - forward * sin) * speed;
        const wishZ = (-right * sin - forward * cos) * speed;
        const blend = 1 - Math.exp(-PLAYER.response * dt);
        const v = this.velocity;
        v.x += (wishX - v.x) * blend;
        v.z += (wishZ - v.z) * blend;

        if (this.flying) {
            const wishY = (Number(input.ascend) - Number(input.descend)) * PLAYER.flyVerticalSpeed;
            v.y += (wishY - v.y) * blend;
        } else {
            if (input.jump && this.onGround) v.y = PLAYER.jumpVelocity;
            v.y -= GRAVITY * dt;
        }

        const canStep = this.onGround && !this.flying && v.y <= 0;
        const moved = moveBody(this.world, this.pos, v, PLAYER.radius, PLAYER.height, dt, canStep ? 1 : 0, canStep);
        this.onGround = moved.ground;
        this.stepOffset = (this.stepOffset - moved.stepped) * Math.exp(-14 * dt);

        if (this.pos.y < VOID_Y) {
            this.respawn();
            this.hurtTimer = 0;
            this.damage(PLAYER.voidDamage);
        }
        this.syncCamera();
    }

    syncCamera() {
        this.yawObject.position.copy(this.eye);
        this.yawObject.position.y += this.stepOffset;
    }

    overlapsBlock(x, y, z) {
        const r = PLAYER.radius;
        return this.pos.x + r > x && this.pos.x - r < x + 1
            && this.pos.z + r > z && this.pos.z - r < z + 1
            && this.pos.y + PLAYER.height > y && this.pos.y < y + 1;
    }
}
