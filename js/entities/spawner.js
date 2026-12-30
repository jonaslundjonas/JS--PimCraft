import { MOBS } from '../config.js';
import { Bunny } from './bunny.js';
import { HotDog } from './hotdog.js';

// To add a creature: write its class and add one line here.
const KINDS = [
    { type: Bunny, rules: MOBS.bunny },
    { type: HotDog, rules: MOBS.hotdog }
];

export class Mobs {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.list = [];
    }

    count(type) { return this.list.filter(m => m instanceof type).length; }
    get bunnyCount() { return this.count(Bunny); }

    clear() {
        this.list.forEach(m => m.dispose());
        this.list = [];
    }

    populate(player) {
        for (const { type, rules } of KINDS) {
            for (let i = 0; i < rules.max; i++) this.spawn(type, player);
        }
    }

    spawn(type, player) {
        for (let attempt = 0; attempt < 10; attempt++) {
            const distance = MOBS.spawnMin + Math.random() * (MOBS.spawnMax - MOBS.spawnMin);
            const angle = Math.random() * Math.PI * 2;
            const x = Math.floor(player.pos.x + Math.cos(angle) * distance);
            const z = Math.floor(player.pos.z + Math.sin(angle) * distance);
            if (!this.world.isLoaded(x, z)) continue;
            const mob = new type(this.world, x + 0.5, this.world.topOf(x, z), z + 0.5);
            this.scene.add(mob.mesh);
            this.list.push(mob);
            return mob;
        }
        return null;
    }

    remove(mob) {
        mob.dispose();
        this.list = this.list.filter(m => m !== mob);
    }

    update(dt, player, time) {
        for (const { type, rules } of KINDS) {
            if (this.count(type) < rules.max && Math.random() < rules.spawnPerSecond * dt) this.spawn(type, player);
        }
        for (const mob of [...this.list]) {
            const rules = KINDS.find(k => mob instanceof k.type).rules;
            const lost = mob.pos.y < -60 || !this.world.isLoaded(Math.floor(mob.pos.x), Math.floor(mob.pos.z));
            if (lost || mob.distanceTo(player.pos) > rules.despawn) {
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
