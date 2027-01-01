import { DIFFICULTY, MOBS } from '../config.js';
import { boxHitsWorld } from '../world/physics.js';
import { Bunny } from './bunny.js';
import { HotDog } from './hotdog.js';
import { MustardSlime } from './slime.js';
import { ChiliSpitter } from './chili.js';
import { ShadowBunny } from './shadowbunny.js';
import { StoneGolem } from './golem.js';
import { BunnyKing } from './bunnyking.js';
import { EvilFrog } from './evilfrog.js';
import { Chicken, Cow, Frog, Llama, Pig, Rabbit, Sheep } from './farm.js';
import { Fish } from './fish.js';
import { Turtle } from './turtle.js';
import { Monkey, Panda } from './jungle.js';
import { Cat, Dachshund, findSpot } from './pets.js';
import { Dragon } from './dragon.js';
import { bake } from './bake.js';

// Friendly animals. The names are used in saves and in the inventory.
export const ANIMALS = { cow: Cow, pig: Pig, sheep: Sheep, chicken: Chicken, rabbit: Rabbit, llama: Llama, frog: Frog, fish: Fish, turtle: Turtle, panda: Panda, monkey: Monkey, dachshund: Dachshund, cat: Cat };
const ANIMAL_NAME = new Map(Object.entries(ANIMALS).map(([name, type]) => [type, name]));
// Who lives where; other places have a bit of everything.
const HOMES = {
    desert: ['llama', 'rabbit'], mesa: ['llama', 'rabbit'], tundra: ['rabbit', 'sheep'], taiga: ['rabbit', 'sheep', 'llama', 'panda'],
    jungle: ['monkey', 'monkey', 'panda', 'panda', 'chicken', 'frog'], forest: ['panda', 'monkey', 'cow', 'pig', 'sheep', 'rabbit', 'frog'], savanna: ['cow', 'llama', 'chicken', 'monkey'], swamp: ['frog', 'frog', 'pig', 'cow']
};
const ANYWHERE = ['cow', 'pig', 'sheep', 'chicken', 'rabbit', 'frog', 'panda', 'monkey'];

// To add an enemy: write its class and add one line here.
const KINDS = [
    { type: Bunny, rules: MOBS.bunny },
    { type: HotDog, rules: MOBS.hotdog },
    { type: MustardSlime, rules: MOBS.slime },
    { type: ChiliSpitter, rules: MOBS.chili },
    { type: EvilFrog, rules: MOBS.evilfrog },
    { type: ShadowBunny, rules: MOBS.shadow },
    { type: StoneGolem, rules: MOBS.golem }
];
const DESPAWN = new Map([...KINDS.map(k => [k.type, k.rules.despawn]), [BunnyKing, MOBS.king.despawn]]);

const PREY = [Bunny, HotDog];        // just as easy to catch in every difficulty

export class Mobs {
    constructor(scene, world, projectiles) {
        this.scene = scene;
        this.world = world;
        this.projectiles = projectiles;
        this.list = [];
        this.level = DIFFICULTY.normal;
        this.age = 0;                   // seconds since this game started
        this.hunted = 0;                // bunnies defeated since the last king
        this.onKill = () => {};         // (mob)
        this.onSlam = () => {};         // (position)
        this.onKing = () => {};
        this.onVoice = () => {};        // (mob)
        this.onSound = () => {};        // (name, position)
        this.onRoar = () => {};         // (dragon)
        this.onSpring = () => {};       // (position), shot up by a spring board
        this.sky = null;                // the birds; they can be hit too, but are no mobs
        this.onPopped = () => {};       // (bubble), when a caught creature is hit
        this.onPet = () => {};          // (pet), when it comes to you
        this.sparks = null;             // for dragon fire
        this.petsDue = [];              // friends that still have to arrive
        this.petTimer = 0;
        this.newDragon();
    }

    // 'cow', 'cat' and so on, or undefined for an enemy.
    nameOf(mob) { return ANIMAL_NAME.get(mob.constructor); }

    get wild() { return this.list.filter(m => ANIMAL_NAME.has(m.constructor) && !m.kept); }
    get placed() { return this.list.filter(m => m.kept); }

    get dragon() { return this.list.find(m => m instanceof Dragon) || null; }

    // A world has one dragon. Its wounds stay when you have to start again.
    newDragon(slain = false) { this.dragonState = { slain, health: null }; }

    // One of each comes to you, unless it is already here.
    callPets() {
        this.petsDue = ['dachshund', 'cat'].filter(name => !this.list.some(m => m instanceof ANIMALS[name]));
        this.petTimer = 1;
    }

    count(type) { return this.list.filter(m => m.constructor === type).length; }
    get bunnyCount() { return this.count(Bunny); }
    get king() { return this.list.find(m => m instanceof BunnyKing) || null; }
    get untilKing() { return Math.max(0, MOBS.king.bunniesNeeded - this.hunted); }

    // Animals you placed can stay, for example when only the mode changes.
    clear(keepPlaced = false) {
        if (this.dragon) this.dragonState.health = this.dragon.health / this.dragon.maxHealth;
        const stay = keepPlaced ? this.placed : [];
        this.list.forEach(m => { if (!stay.includes(m)) m.dispose(); });
        this.list = stay;
        this.age = 0;
        this.hunted = 0;
    }

    // peaceful: only animals, for Build mode.
    populate(player, peaceful = false) {
        for (const { type, rules } of KINDS) {
            if (rules.after > 0 || peaceful) continue;
            for (let i = 0; i < this.most(type, rules); i++) this.spawn(type, player);
        }
        for (let i = 0; i < MOBS.wildAnimals; i++) this.spawnWild(player, 12);
    }

    // How many of an enemy there can be at the same time.
    most(type, rules) { return type === HotDog ? rules.max : Math.max(1, Math.round(rules.max * this.level.crowd)); }

    add(mob) {
        mob.mobs = this;
        bake(mob);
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
            if (!this.world.isLoaded(x, z) || !this.world.isDry(x, z)) continue;
            const mob = new type(this.world, x + 0.5, this.world.topOf(x, z), z + 0.5);
            // Big creatures need room: lift them clear of the blocks beside them.
            for (let i = 0; i < 8 && this.isStuck(mob); i++) mob.pos.y++;
            if (!this.isStuck(mob)) {
                if (!ANIMAL_NAME.has(type) && !PREY.includes(type)) mob.health = mob.maxHealth = Math.max(1, Math.round(mob.health * this.level.health));
                return this.add(mob);
            }
            mob.dispose();
        }
        return null;
    }

    spawnWild(player, min = MOBS.spawnMin) {
        const { terrain } = this.world;
        const biome = terrain.biome ? terrain.biome(Math.floor(player.pos.x), Math.floor(player.pos.z)) : '';
        const names = HOMES[biome] || ANYWHERE;
        return this.spawn(ANIMALS[names[Math.floor(Math.random() * names.length)]], player, min);
    }

    // Fish and turtles.
    spawnInWater(type, player) {
        for (let attempt = 0; attempt < 12; attempt++) {
            const angle = Math.random() * Math.PI * 2, distance = 6 + Math.random() * 40;
            const x = Math.floor(player.pos.x + Math.cos(angle) * distance), z = Math.floor(player.pos.z + Math.sin(angle) * distance);
            if (!this.world.isLoaded(x, z)) continue;
            const top = this.world.topOf(x, z) - 1;
            const wet = y => this.world.liquidAt(x + 0.5, y + 0.5, z + 0.5) === 'water';
            if (!wet(top) || !wet(top - 1)) continue;
            let deep = 1;
            while (deep < 7 && wet(top - deep - 1)) deep++;
            return this.add(new type(this.world, x + 0.5, top - Math.floor(Math.random() * deep) + 0.05, z + 0.5));
        }
        return null;
    }

    // An animal put down by the player. Returns null when there is no room.
    place(name, x, y, z) {
        const mob = new ANIMALS[name](this.world, x, y, z);
        const wrong = this.isStuck(mob) || (name === 'fish' && !mob.inWater);
        if (wrong) { mob.dispose(); return null; }
        mob.kept = true;
        return this.add(mob);
    }

    // The placed animals, for the save file.
    describePlaced() {
        return this.placed.map(m => [ANIMAL_NAME.get(m.constructor), ...['x', 'y', 'z'].map(k => Math.round(m.pos[k] * 100) / 100)]);
    }

    restorePlaced(list) {
        for (const [name, x, y, z] of list) {
            const mob = new ANIMALS[name](this.world, x, y, z);
            mob.kept = true;
            this.add(mob);
        }
    }

    isStuck(mob) { return boxHitsWorld(this.world, mob.pos.x, mob.pos.y, mob.pos.z, mob.half, mob.height); }

    remove(mob) {
        mob.dispose();
        this.list = this.list.filter(m => m !== mob);
    }

    // Every way to hurt a creature ends up here.
    // pierces: an arrow, the only thing that gets through a dragon's scales.
    hurt(mob, damage, direction = null, push = 0, up = 0, pierces = false) {
        if (mob.bubble) { this.onPopped(mob.bubble); return; }       // only the bubble breaks
        if (mob.bird) { if (!mob.falling) this.sky.strike(mob, direction); return; }
        if (mob.health <= 0 || !this.list.includes(mob) || (mob.armored && !pierces)) return;
        mob.takeHit(damage, direction, push, up);
        if (mob.health > 0) return;
        this.remove(mob);
        this.onKill(mob);
        if (mob instanceof BunnyKing) this.hunted = 0;
        if (mob.constructor === Bunny) this.hunted++;
        if (mob instanceof Dragon) this.dragonState.slain = true;
    }

    // Hurts everything within a radius, pushing it away from the center.
    hurtAround(center, radius, damage, push, up) {
        for (const mob of [...this.list, ...this.sky.birds.filter(b => b.visible)]) {
            const middle = new THREE.Vector3(mob.pos.x, mob.pos.y + mob.height / 2, mob.pos.z);
            const away = middle.clone().sub(center);
            if (away.length() - mob.half > radius) continue;
            away.y = 0;
            this.hurt(mob, damage, away.lengthSq() > 0 ? away.normalize() : away, push, up);
        }
    }

    // build: no enemies. Wild animals and fish live in both modes.
    update(dt, player, time, build = false) {
        if (!build) this.spawnEnemies(dt, player);
        if (Math.random() < dt * 0.6) {
            const wild = this.wild, count = type => wild.filter(m => m instanceof type).length;
            const fish = count(Fish), turtles = count(Turtle);
            if (fish < MOBS.wildFish) this.spawnInWater(Fish, player);
            if (turtles < MOBS.wildTurtles) this.spawnInWater(Turtle, player);
            if (wild.length - fish - turtles < MOBS.wildAnimals) this.spawnWild(player);
        }

        this.bringPets(dt, player);
        for (const mob of [...this.list]) {
            if (mob.health <= 0) continue;
            if (mob.roams) {
                mob.update(dt, player);
                if (player.health <= 0) return;
                continue;
            }
            const loaded = this.world.isLoaded(Math.floor(mob.pos.x), Math.floor(mob.pos.z));
            // Placed animals wait, asleep and unseen, until you come back.
            if (mob.kept) mob.mesh.visible = loaded;
            if (mob.pet && (!loaded || mob.pos.y < -60)) { mob.rejoin(player); continue; }
            if (mob.kept && !loaded) continue;
            const limit = DESPAWN.get(mob.constructor) || MOBS.animalDespawn;
            if (mob.pos.y < -60 || !loaded || (!mob.kept && mob.distanceTo(player.pos) > limit)) {
                this.remove(mob);
                continue;
            }
            if (mob.bubble || mob.riding) continue;     // floats, or sits in a wagon; see bubbles.js and wagons.js
            mob.update(dt, player, time);
            if (player.health <= 0) return;     // the world is being reset
        }
    }

    bringPets(dt, player) {
        if (!this.petsDue.length || (this.petTimer -= dt) > 0) return;
        this.petTimer = 0.6;
        const pet = new ANIMALS[this.petsDue[0]](this.world, 0, 0, 0);
        const spot = player.onGround && pet.canFollow(player) && findSpot(this.world, player, pet.half, pet.height, pet.side);
        if (!spot) { pet.dispose(); return; }
        pet.pos.set(...spot);
        this.petsDue.shift();
        this.add(pet);
        this.onPet(pet);
    }

    bringDragon() {
        const { seed } = this.world.terrain;
        const angle = ((seed.x * 7 + seed.z * 13) % 360) / 180 * Math.PI, r = MOBS.dragon.home;
        const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
        const dragon = new Dragon(this.world, new THREE.Vector3(x, this.world.terrain.surface(Math.floor(x), Math.floor(z)) + 28, z));
        dragon.maxHealth = Math.round(dragon.maxHealth * this.level.health);
        dragon.health = Math.max(1, Math.round(dragon.maxHealth * (this.dragonState.health ?? 1)));
        this.add(dragon);
    }

    spawnEnemies(dt, player) {
        this.age += dt;
        if (!this.dragonState.slain && !this.dragon) this.bringDragon();
        for (const { type, rules } of KINDS) {
            if (this.age < rules.after * this.level.wait || Math.random() >= rules.spawnPerSecond * this.level.crowd * dt) continue;
            if (this.count(type) < this.most(type, rules)) this.spawn(type, player);
        }
        if (this.untilKing === 0 && !this.king && this.spawn(BunnyKing, player, 14, 22)) this.onKing();
    }

    // The closest creature hit by a ray, or null. Tools do not hit your pets.
    // grow: how much bigger birds are, for shots that need not be exact.
    raycast(origin, direction, maxDistance, pets = true, grow = 0) {
        const ray = new THREE.Ray(origin, direction);
        const point = new THREE.Vector3();
        let best = null;
        for (const mob of [...this.list, ...this.sky.birds]) for (const box of mob.pet && !pets ? [] : mob.hitBoxes(grow)) {
            const inside = box.containsPoint(origin);
            if (!inside && !ray.intersectBox(box, point)) continue;
            const distance = inside ? 0 : point.distanceTo(origin);
            if (distance > maxDistance || (best && distance >= best.distance)) continue;
            best = { mob, distance, point: inside ? origin.clone() : point.clone() };
        }
        return best;
    }
}
