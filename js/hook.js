const SPEED = 26;
const REACH = 45;
const LONGEST = 3;              // seconds

// The grappling hook: pulls the player towards a block.
export class Hook {
    constructor(scene, world, player) {
        this.world = world;
        this.player = player;
        this.target = null;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
        this.rope = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: 0x3D2A1C }));
        this.rope.frustumCulled = false;
        this.rope.visible = false;
        scene.add(this.rope);
    }

    // Returns the point it grabbed, or null.
    shoot(eye, look) {
        const hit = this.world.raycast(eye, look, REACH);
        this.target = hit ? hit.point.clone() : null;
        this.time = 0;
        return this.target;
    }

    release() {
        this.target = null;
        this.rope.visible = false;
    }

    // Runs before the player moves, so walls still stop you.
    update(dt, input) {
        if (!this.target) return;
        this.time += dt;
        const { player } = this;
        const way = this.target.clone().sub(player.eye);
        const distance = way.length();
        if (distance < 1.9 || this.time > LONGEST || input.jump) {
            player.velocity.y = Math.max(player.velocity.y, 9);     // a hop over the edge
            this.release();
            return;
        }
        player.pulled = way.normalize().multiplyScalar(Math.min(SPEED, 8 + distance * 3));
        const p = this.rope.geometry.attributes.position;
        const hand = player.eye;
        p.setXYZ(0, hand.x, hand.y - 0.35, hand.z);
        p.setXYZ(1, this.target.x, this.target.y, this.target.z);
        p.needsUpdate = true;
        this.rope.visible = true;
    }
}
