import { MOBS } from '../config.js';
import { boxHitsWorld } from '../world/physics.js';
import { Bunny } from './bunny.js';
import { HotDog } from './hotdog.js';
import { MustardSlime } from './slime.js';
import { ChiliSpitter } from './chili.js';
import { ShadowBunny } from './shadowbunny.js';
import { StoneGolem } from './golem.js';
import { BunnyKing } from './bunnyking.js';

// To add a creature: write its class and add one line here.
const KINDS = [
    { type: Bunny, rules: MOBS.bunny },
    { type: HotDog, rules: MOBS.hotdog },
    { type: MustardSlime, rules: MOBS.slime },
    { type: ChiliSpitter, rules: MOBS.chili },
    { type: ShadowBunny, rules: MOBS.shadow },
    { type: StoneGolem, rules: MOBS.golem }
];
const DESPAWN = new Map([...KINDS.map(k => [k.type, k.rules.despawn]), [BunnyKing, MOBS.king.despawn]]);

export class Mobs {
    constructor(scene, world, projectiles) {
        this.scene = scene;
        this.world = world;
        this.projectiles = projectiles;
        this.list = [];
        this.age = 0;                   // seconds since this game started
        this.hunted = 0;                // bunnies defeated since the last king
        this.onKill = () => {};         // (mob)
        this.onSlam = () => {};         // (position)
        this.onKing = () => {};
    }

    count(type) { return this.list.filter(m => m.constructor === type).length; }
    get bunnyCount() { return this.count(Bunny); }
    get king() { return this.list.find(m => m instanceof BunnyKing) || null; }
    get untilKing() { return Math.max(0, MOBS.king.bunniesNeeded - this.hunted); }

    clear() {
        this.list.forEach(m => m.dispose());
        this.list = [];
        this.age = 0;
        this.hunted = 0;
    }

    populate(player) {
        for (const { type, rules } of KINDS) {
            if (rules.after > 0) continue;
            for (let i = 0; i < rules.max; i++) this.spawn(type, player);
        }
    }

    add(mob) {
        mob.mobs = this;
        this.scene.add(mob.mesh);
        this.list.push(mob);
        return mob;
    }

    spawn(type, player, min = MOBS.spawnMin, max = MOBS.spawnMax) {
        for (let attempt = 0; attempt < 20; attempt++) {
            const distance = min + Math.random() * (max - min);
            const angle = Math.random() * Math.PI * 2;
            const x = Math.floor(player.pos.x + Math.cos(angle) * distance);
            const z = Math.floor(player.pos.z + Math.sin(angle) * distance);
            if (!this.world.isLoaded(x, z)) continue;
            const mob = new type(this.world, x + 0.5, this.world.topOf(x, z), z + 0.5);
            // Big creatures need room: lift them clear of the blocks beside them.
            for (let i = 0; i < 8 && this.isStuck(mob); i++) mob.pos.y++;
            if (!this.isStuck(mob)) return this.add(mob);
            mob.dispose();
        }
        return null;
    }

    isStuck(mob) { return boxHitsWorld(this.world, mob.pos.x, mob.pos.y, mob.pos.z, mob.half, mob.height); }

    remove(mob) {
        mob.dispose();
        this.list = this.list.filter(m => m !== mob);
    }

    // Every way to hurt a creature ends up here.
    hurt(mob, damage, direction = null, push = 0, up = 0) {
        if (mob.health <= 0) return;
        mob.takeHit(damage, direction, push, up);
        if (mob.health > 0) return;
        this.remove(mob);
        this.onKill(mob);
        if (mob instanceof BunnyKing) this.hunted = 0;
        if (mob.constructor === Bunny) this.hunted++;
    }

    // Hurts everything within a radius, pushing it away from the center.
    hurtAround(center, radius, damage, push, up) {
        for (const mob of [...this.list]) {
            const middle = new THREE.Vector3(mob.pos.x, mob.pos.y + mob.height / 2, mob.pos.z);
            const away = middle.clone().sub(center);
            if (away.length() - mob.half > radius) continue;
            away.y = 0;
            this.hurt(mob, damage, away.lengthSq() > 0 ? away.normalize() : away, push, up);
        }
    }

    update(dt, player, time) {
        this.age += dt;
        for (const { type, rules } of KINDS) {
            if (this.age < rules.after || Math.random() >= rules.spawnPerSecond * dt) continue;
            if (this.count(type) < rules.max) this.spawn(type, player);
        }
        if (this.untilKing === 0 && !this.king && this.spawn(BunnyKing, player, 14, 22)) this.onKing();

        for (const mob of [...this.list]) {
            if (mob.health <= 0) continue;
            const lost = mob.pos.y < -60 || !this.world.isLoaded(Math.floor(mob.pos.x), Math.floor(mob.pos.z));
            if (lost || mob.distanceTo(player.pos) > DESPAWN.get(mob.constructor)) {
                this.remove(mob);
                continue;
            }
            mob.update(dt, player, time);
            if (player.health <= 0) return;     // the world is being reset
        }
    }

    // The closest creature hit by a ray, or null.
    raycast(origin, direction, maxDistance) {
        const ray = new THREE.Ray(origin, direction);
        const point = new THREE.Vector3();
        let best = null;
        for (const mob of this.list) {
            const box = mob.hitBox();
            const inside = box.containsPoint(origin);
            if (!inside && !ray.intersectBox(box, point)) continue;
            const distance = inside ? 0 : point.distanceTo(origin);
            if (distance > maxDistance || (best && distance >= best.distance)) continue;
            best = { mob, distance, point: inside ? origin.clone() : point.clone() };
        }
        return best;
    }

    overlapsBlock(x, y, z) {
        return this.list.some(m => m.pos.x + m.half > x && m.pos.x - m.half < x + 1
            && m.pos.z + m.half > z && m.pos.z - m.half < z + 1
            && m.pos.y + m.height > y && m.pos.y < y + 1);
    }
}
