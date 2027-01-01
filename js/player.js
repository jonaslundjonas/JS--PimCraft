import { PLAYER, GRAVITY, VOID_Y } from './config.js';
import { AIR, BLOCKS } from './world/blocks.js';
import { boxHitsWorld, moveBody } from './world/physics.js';

const BURN_EVERY = 0.25;                // seconds between two bits of energy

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

        this.hardness = 1;              // how much everything hurts, from the difficulty
        this.health = PLAYER.maxHealth;
        this.flying = false;
        this.onGround = false;
        this.hurtTimer = 0;
        this.burnTimer = 0;                     // until lava takes the next bit
        this.safe = false;                      // Build mode: nothing can hurt you
        this.pulled = null;                     // speed given by the grappling hook
        this.boosts = { shield: 0, speed: 0, power: 0 };    // seconds left
        this.stepOffset = 0;                    // smooths the camera when stepping up
        this.onHealth = () => {};               // ('hurt' | 'heal' | 'reset')
        this.onDeath = () => {};
        this.onFlying = () => {};
        this.onMove = () => {};                 // ('jump' | 'land' | 'bounce' | 'step')
        this.walked = 0;
        this.swimming = false;
        this.seat = null;                       // where you sit, and where you stood before; ride: in a wagon
        this.onLift = false;                    // on an elevator: the jump button means up
        this.againstWall = false;
    }

    get eye() {
        return new THREE.Vector3(this.pos.x, this.pos.y + this.eyeHeight, this.pos.z);
    }

    get eyeHeight() { return this.seat ? PLAYER.sitHeight : PLAYER.eyeHeight; }

    // With your head below the surface.
    get underwater() {
        const { x, y, z } = this.eye;
        return this.world.liquidAt(x, y, z) === 'water';
    }

    get lookDirection() {
        return new THREE.Vector3(0, 0, -1).applyEuler(
            new THREE.Euler(this.pitchObject.rotation.x, this.yawObject.rotation.y, 0, 'YXZ'));
    }

    // --- Sitting: until you move, jump, fly or get hurt ---
    // yaw: the way the chair is facing.
    sit(x, y, z, yaw) {
        this.seat = { from: this.seat ? this.seat.from : this.pos.clone() };
        this.pos.set(x, y, z);
        this.velocity.set(0, 0, 0);
        this.setLook(yaw, 0);
        this.onGround = true;
        this.stepOffset = 0;
        this.syncCamera();
    }

    // In a wagon, which moves you from now on.
    ride(wagon) {
        if (this.flying) this.setFlying(false);
        this.seat = { from: this.pos.clone(), ride: wagon };
        this.velocity.set(0, 0, 0);
        this.onGround = true;
    }

    stand() {
        if (!this.seat) return;
        const { from, ride } = this.seat;
        if (ride) {
            // Out at the side where there is room.
            const { x, y, z } = this.pos, yaw = ride.yaw || 0;
            this.seat = null;
            for (const [turn, up] of [[1, 0], [-1, 0], [1, 1], [-1, 1], [0, 1], [2, 0]]) {
                const a = yaw + turn * Math.PI / 2, nx = x + Math.sin(a) * 1.05, nz = z + Math.cos(a) * 1.05, ny = Math.floor(y) + up + 0.01;
                if (boxHitsWorld(this.world, nx, ny, nz, PLAYER.radius, PLAYER.height)) continue;
                this.pos.set(nx, ny, nz);
                break;
            }
            this.unstick();
            return;
        }
        this.seat = null;
        const { x, y, z } = this.pos;
        this.pos.copy(from);
        // Somebody built there: on top of the chair then.
        if (boxHitsWorld(this.world, from.x, from.y + 0.01, from.z, PLAYER.radius, PLAYER.height)) {
            this.pos.set(x, Math.floor(y) + 1, z);
            this.unstick();
        }
        this.syncCamera();
    }

    // Chair gone, hurt, or on your feet again?
    keepSeat(input) {
        if (!this.seat) return false;
        if (this.seat.ride) {
            this.velocity.set(0, 0, 0);
            if (!input.jump && !this.flying && !this.pulled) return true;
            this.stand();
            this.velocity.y = 4;
            return false;
        }
        const table = this.world.spinnerAt(this.pos), { x, y, z } = table ? table.turn(this.pos.clone(), -1) : this.pos;
        const chair = BLOCKS[this.world.get(Math.floor(x), Math.floor(y), Math.floor(z))];
        const up = Math.hypot(input.forward, input.right) > 0.3 || input.jump || this.flying || this.pulled || !chair?.seat || this.velocity.lengthSq() > 0.01;
        if (up) this.stand();
        return !up;
    }

    // --- Placement ---
    respawn() {
        this.pos.copy(this.world.findSpawn());
        this.velocity.set(0, 0, 0);
        this.setLook(0, 0);
        this.syncCamera();
    }

    reset() {
        this.seat = null;
        this.setFlying(false);
        this.health = PLAYER.maxHealth;
        this.hurtTimer = 0;
        for (const name in this.boosts) this.boosts[name] = 0;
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
    damage(amount, from = null, ignoreShield = false) {
        if (this.safe || this.hurtTimer > 0 || this.health <= 0) return;
        if (this.boosts.shield > 0 && !ignoreShield) return;
        this.hurtTimer = PLAYER.hurtCooldown;
        this.health = Math.max(0, this.health - Math.max(1, Math.round(amount * this.hardness)));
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

    // Lava takes energy bit by bit, for as long as you are in it, until you are dead.
    burn(dt) {
        const { x, y, z } = this.pos, r = PLAYER.radius * 0.8;
        const hot = [[0, 0], [r, r], [r, -r], [-r, r], [-r, -r]].some(([dx, dz]) =>
            [0.05, 0.9, PLAYER.eyeHeight].some(up => this.world.liquidAt(x + dx, y + up, z + dz) === 'lava'));
        this.burnTimer = hot ? this.burnTimer - dt : Math.min(this.burnTimer, 0);
        if (!hot || this.burnTimer > 0) return;
        this.burnTimer += BURN_EVERY;
        if (this.safe || this.health <= 0 || this.boosts.shield > 0) return;
        this.health = Math.max(0, this.health - Math.max(1, Math.round(PLAYER.lavaDrain * BURN_EVERY * this.hardness)));
        this.onHealth('burn');
        if (this.health <= 0) this.onDeath();
    }

    fill() {
        this.health = PLAYER.maxHealth;
        this.onHealth('reset');
    }

    heal(amount) {
        this.health = Math.min(PLAYER.maxEnergy, this.health + amount);
        this.onHealth('heal');
    }

    boost(name, seconds) { this.boosts[name] = Math.max(this.boosts[name], seconds); }

    // --- Every frame ---
    update(dt, input) {
        const v0 = this.velocity.y;
        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        for (const name in this.boosts) this.boosts[name] = Math.max(0, this.boosts[name] - dt);
        this.setLook(this.yawObject.rotation.y - input.lookX, this.pitchObject.rotation.x - input.lookY);
        input.lookX = input.lookY = 0;

        if (this.keepSeat(input)) { this.burn(dt); this.syncCamera(); return; }
        let forward = input.forward, right = input.right;
        const len = Math.hypot(forward, right);
        if (len > 1) { forward /= len; right /= len; }     // a stick pushed halfway walks slowly
        const liquid = this.world.liquidAt(this.pos.x, this.pos.y + 0.5, this.pos.z);
        const swimming = liquid !== null && !this.flying;
        if (swimming !== this.swimming) {
            this.swimming = swimming;
            if (swimming && v0 < -3) this.onMove('splash');
        }
        const rung = this.world.get(Math.floor(this.pos.x), Math.floor(this.pos.y + 0.4), Math.floor(this.pos.z));
        const climbing = !this.flying && rung !== AIR && BLOCKS[rung].climb;
        const ground = this.onGround && !this.flying ? this.world.blockUnder(this.pos) : null;
        const base = this.flying ? PLAYER.flySpeed : input.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
        const speed = base * (swimming ? (liquid === 'lava' ? 0.35 : 0.6) : 1) * (this.boosts.speed > 0 ? PLAYER.speedBoost : 1);
        const yaw = this.yawObject.rotation.y;
        const sin = Math.sin(yaw), cos = Math.cos(yaw);
        // The current takes you along.
        const [pushX, pushZ] = swimming ? this.world.currentAt(this.pos.x, this.pos.y + 0.5, this.pos.z) : [0, 0];
        const push = liquid === 'lava' ? 0.6 : 2.2;
        const wishX = (right * cos - forward * sin) * speed + pushX * push;
        const wishZ = (-right * sin - forward * cos) * speed + pushZ * push;
        const blend = 1 - Math.exp(-(ground?.slippery ? PLAYER.iceResponse : PLAYER.response) * dt);
        const v = this.velocity;
        v.x += (wishX - v.x) * blend;
        v.z += (wishZ - v.z) * blend;

        if (this.flying) {
            const wishY = (Number(input.ascend) - Number(input.descend)) * PLAYER.flyVerticalSpeed;
            v.y += (wishY - v.y) * blend;
        } else if (climbing) {
            // Walk against a ladder or jump to go up; sprint key holds on; otherwise slide down.
            const wish = input.jump || (len > 0.1 && forward > 0) ? 5 : input.sprint ? 0 : -3;
            v.y += (wish - v.y) * Math.min(1, dt * 14);
        } else if (swimming) {
            const wish = input.jump || input.ascend ? 4.5 : input.descend ? -5 : -1.4;
            v.y += (wish - v.y) * Math.min(1, dt * 5);
            if (input.jump && this.againstWall) v.y = 8.5;      // climb out at the shore
        } else {
            if (input.jump && this.onGround && !(this.onLift && input.ascend)) {
                v.y = PLAYER.jumpVelocity;
                this.onMove('jump');
            }
            v.y -= GRAVITY * dt;
        }

        const canStep = !this.flying && ((this.onGround && v.y <= 0) || swimming);
        if (this.pulled) { v.copy(this.pulled); this.pulled = null; }
        const fallSpeed = -v.y;
        const wasOnGround = this.onGround;
        const { x: oldX, z: oldZ } = this.pos;
        const moved = moveBody(this.world, this.pos, v, PLAYER.radius, PLAYER.height, dt, canStep ? 1 : 0, canStep);
        this.onGround = moved.ground;
        this.againstWall = moved.wallX || moved.wallZ;
        if (moved.ground && !this.flying && fallSpeed > 5 && this.world.blockUnder(this.pos)?.bouncy) {
            v.y = Math.min(24, Math.max(16, fallSpeed * 0.95));
            this.onGround = false;
            this.onMove('bounce');
        } else if (moved.ground && !this.flying && this.world.blockUnder(this.pos)?.machine?.launch) {
            v.y = this.world.blockUnder(this.pos).machine.launch;
            this.onGround = false;
            this.onMove('spring');
        } else if (moved.ground && !wasOnGround && fallSpeed > 6) this.onMove('land');
        if (this.onGround && !this.flying) {
            this.walked += Math.hypot(this.pos.x - oldX, this.pos.z - oldZ);
            if (this.walked > 2.6) { this.walked = 0; this.onMove('step'); }
        }
        if (swimming && Math.hypot(v.x, v.z) > 1.5) {
            this.strokes = (this.strokes || 0) - dt;
            if (this.strokes <= 0) { this.strokes = 0.75; this.onMove('stroke'); }
        }
        this.burn(dt);
        this.stepOffset = (this.stepOffset - moved.stepped) * Math.exp(-14 * dt);

        if (this.pos.y < VOID_Y) {
            this.respawn();
            this.hurtTimer = 0;
            this.damage(PLAYER.voidDamage, null, true);
        }
        this.syncCamera();
    }

    syncCamera() {
        this.yawObject.position.copy(this.eye);
        this.yawObject.position.y += this.stepOffset;
    }
}
