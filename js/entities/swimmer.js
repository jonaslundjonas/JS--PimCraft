import { GRAVITY } from '../config.js';
import { moveBody } from '../world/physics.js';
import { Mob } from './mob.js';

const TURNS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI];
const SIDES = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const LOOK_AHEAD = 1.8;

// Base for creatures that live in water: they look for open water with their
// whole body, so they never end up inside a block.
export class Swimmer extends Mob {
    constructor(world, x, y, z, { speed, fleeSpeed, fleeFrom, ...body }) {
        super(world, x, y, z, body);
        this.speed = speed;
        this.fleeSpeed = fleeSpeed;
        this.fleeFrom = fleeFrom;               // how close you can get before it swims off
        this.friendly = true;
        this.kept = false;
        this.heading = Math.random() * Math.PI * 2;     // where it is going
        this.wish = this.heading;                       // where it would like to go
        this.climb = 0;
        this.turnTimer = 0;
        this.lookTimer = 0;
        this.beat = Math.random() * 6;
        this.pace = 0;
    }

    wet(x, y, z) { return this.world.liquidAt(x, y, z) === 'water'; }
    get inWater() { return this.wet(this.pos.x, this.pos.y + this.height * 0.4, this.pos.z); }

    // Is there water around the whole body at this place?
    room(x, y, z) {
        const r = this.half;
        return SIDES.every(([sx, sz]) => this.wet(x + r * sx, y + 0.03, z + r * sz) && this.wet(x + r * sx, y + this.height * 0.8, z + r * sz));
    }

    // How far it can swim this way before something is in the way.
    openWay(angle) {
        const dx = Math.sin(angle), dz = Math.cos(angle);
        let far = 0;
        for (let d = 0.3; d <= LOOK_AHEAD; d += 0.3) {
            if (!this.room(this.pos.x + dx * d, this.pos.y, this.pos.z + dz * d)) break;
            far = d;
        }
        return far;
    }

    // The way closest to where it wants to go that is open.
    chooseWay() {
        const side = Math.random() < 0.5 ? 1 : -1;
        let best = this.wish, most = -Infinity;
        for (const turn of TURNS) {
            const angle = this.wish + turn * side;
            const score = this.openWay(angle) - Math.abs(turn) * 0.25;
            if (score > most) { most = score; best = angle; }
        }
        this.heading = best;
    }

    update(dt, player) {
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
            if (this.flashTimer <= 0) this.setFlash(0x000000);
        }
        if (!this.burn(dt)) return;
        const p = this.pos;
        if (this.world.isSolid(Math.floor(p.x), Math.floor(p.y + this.height * 0.4), Math.floor(p.z)) && this.escape()) return;
        if (this.inWater) this.swimAbout(dt, player);
        else this.onLand(dt);
        let turn = this.heading - this.mesh.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        this.mesh.rotation.y += turn * Math.min(1, dt * 6);
        this.beat += dt * (5 + this.pace * 3);
        this.pose();
    }

    swimAbout(dt, player) {
        const p = this.pos;
        this.dryTime = 0;
        this.velocity.set(0, 0, 0);
        const { meal } = this;
        const scared = !meal && !(this.full > 0) && this.flatDistanceTo(player.pos) < this.fleeFrom && Math.abs(player.pos.y - p.y) < 4;
        this.turnTimer -= dt;
        this.lookTimer -= dt;
        if (this.turnTimer <= 0) {
            this.turnTimer = 1.5 + Math.random() * 3;
            this.wish = this.heading + (Math.random() - 0.5) * 2.2;
            this.climb = this.newClimb();
            this.lookTimer = 0;
        }
        if (meal) {
            this.wish = Math.atan2(meal.pos.x - p.x, meal.pos.z - p.z);
            this.climb = Math.max(-1.2, Math.min(1.2, (meal.pos.y - this.height * 0.5 - p.y) * 2));
        }
        if (this.lookTimer <= 0) {
            this.lookTimer = 0.25;
            if (scared) this.wish = Math.atan2(p.x - player.pos.x, p.z - player.pos.z);
            this.chooseWay();
        }

        const speed = this.pace = this.eating ? 0 : scared ? this.fleeSpeed : this.speed * (meal ? 1.6 : 1);
        const [pushX, pushZ] = this.world.currentAt(p.x, p.y + this.height * 0.4, p.z);
        const dx = (Math.sin(this.heading) * speed + pushX * 0.6) * dt, dz = (Math.cos(this.heading) * speed + pushZ * 0.6) * dt;
        const cramped = !this.room(p.x, p.y, p.z);
        if (cramped) this.toMiddle(dt);
        else {
            // Slides along a wall instead of stopping at it.
            if (this.room(p.x + dx, p.y, p.z + dz)) { p.x += dx; p.z += dz; }
            else if (this.room(p.x + dx, p.y, p.z)) { p.x += dx; this.lookTimer = 0; this.wish = this.heading; }
            else if (this.room(p.x, p.y, p.z + dz)) { p.z += dz; this.lookTimer = 0; this.wish = this.heading; }
            else { this.wish = Math.random() * Math.PI * 2; this.lookTimer = 0; }
            const y = p.y + this.climb * dt;
            if (this.room(p.x, y, p.z)) p.y = y; else this.climb = -this.climb;
        }
    }

    newClimb() { return (Math.random() - 0.5) * 0.8; }

    // Something was built around it, or the water sank: move to the middle of
    // the water here, where there is room.
    toMiddle(dt) {
        const p = this.pos, step = Math.min(1, dt * 4);
        const x = Math.floor(p.x) + 0.5, y = Math.floor(p.y + this.height * 0.4) + 0.04, z = Math.floor(p.z) + 0.5;
        p.x += (x - p.x) * step;
        p.y += (y - p.y) * step;
        p.z += (z - p.z) * step;
    }

    // The closest water within a few blocks, or null.
    nearestWater(range) {
        const { pos: p } = this;
        const x0 = Math.floor(p.x), y0 = Math.floor(p.y + 0.1), z0 = Math.floor(p.z);
        let best = null, least = Infinity;
        for (let x = x0 - range; x <= x0 + range; x++) for (let z = z0 - range; z <= z0 + range; z++) for (let y = y0 - 3; y <= y0 + 1; y++) {
            const distance = (x - x0) ** 2 + (z - z0) ** 2 + (y - y0) ** 2;
            if (distance < least && this.wet(x + 0.5, y + 0.3, z + 0.5)) { least = distance; best = [x + 0.5, y + 0.05, z + 0.5]; }
        }
        return best;
    }

    // A block was put where it was: out of there, into water or on top.
    escape() {
        const water = this.nearestWater(2);
        if (water) this.pos.set(...water);
        else {
            const x = Math.floor(this.pos.x), z = Math.floor(this.pos.z);
            let y = Math.floor(this.pos.y + this.height * 0.4);
            while (this.world.isSolid(x, y, z)) y++;
            this.pos.set(x + 0.5, y + 0.01, z + 0.5);
        }
        this.velocity.set(0, 0, 0);
        return false;
    }

    // Out of the water: knows the way back when it is close.
    onLand(dt) {
        this.shoreTimer = (this.shoreTimer || 0) - dt;
        if (this.shoreTimer <= 0) {
            this.shoreTimer = 1;
            this.home = this.nearestWater(7);
            if (this.home) this.heading = Math.atan2(this.home[0] - this.pos.x, this.home[2] - this.pos.z);
            else this.heading += (Math.random() - 0.5) * 2;
        }
        if (this.meal) this.heading = Math.atan2(this.meal.pos.x - this.pos.x, this.meal.pos.z - this.pos.z);
        this.crawl(dt);
        if (this.eating) this.velocity.x = this.velocity.z = 0;
        this.keepFromLava(dt);
        if (!this.velocity.x && !this.velocity.z && this.overLava(this.pos.x, this.pos.z)) this.heading += dt * 3;
        this.velocity.y -= GRAVITY * dt;
        const moved = moveBody(this.world, this.pos, this.velocity, this.half, this.height, dt, this.stepHeight, this.onGround);
        this.onGround = moved.ground;
        if (moved.wallX || moved.wallZ) { this.heading += 1 + Math.random(); this.shoreTimer = 1.5; }
        this.dryTime = (this.dryTime || 0) + dt;
        if (this.dryTime > this.lastsDry && !this.kept) this.mobs.remove(this);
    }

    get lastsDry() { return 12; }
    crawl() {}
    pose() {}
}
