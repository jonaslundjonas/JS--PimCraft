import { glue } from './entities/bake.js';
import { boxHitsWorld } from './world/physics.js';
import { FOODS, likes, menuFor } from './world/food.js';

const MOST = 24;                // pieces of food lying around
const LASTS = 90;               // seconds before nobody wants it any more
const SEES = 18;                // from this far an animal notices food
const BIRD_SEES = 70;
const BITES = 1.9;              // seconds to eat it
const FULL = 12;                // seconds before it is hungry again
const PATIENCE = 14;            // gives up when it cannot get there

const HEART = ['0110110', '1111111', '1121111', '0111110', '0011100', '0001000'];
function heartPicture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    HEART.forEach((row, y) => [...row].forEach((dot, x) => {
        if (dot === '0') return;
        ctx.fillStyle = dot === '2' ? '#FFFFFF' : '#FF3B62';
        ctx.fillRect(2 + x * 4, 4 + y * 4, 4, 4);
    }));
    const map = new THREE.CanvasTexture(canvas);
    map.magFilter = THREE.NearestFilter;
    return new THREE.SpriteMaterial({ map, alphaTest: 0.5 });
}

// Food you gave to the animals. It lies on the ground or floats on the water.
// The closest hungry animal that likes it gets mob.meal, and its think() walks
// there; mob.eating is true while it eats.
export class Feeding {
    constructor(scene, world, mobs, birds, particles) {
        Object.assign(this, { scene, world, mobs, birds, particles });
        this.list = [];
        this.hearts = [];
        this.heart = heartPicture();
        this.models = {};
        this.material = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c1c1c });
        this.onBite = () => {};         // (position)
    }

    model(food) {
        return this.models[food] ||= glue(FOODS[food].parts.map(([color, w, h, d, x, y, z]) => {
            const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
            box.position.set(x, y, z);
            return box;
        }));
    }

    clear() {
        for (const piece of [...this.list]) this.remove(piece);
        this.hearts.forEach(h => this.scene.remove(h.sprite));
        this.hearts = [];
    }

    remove(piece) {
        this.release(piece);
        this.scene.remove(piece.mesh);
        this.list = this.list.filter(p => p !== piece);
    }

    // Puts a piece down for whoever wants it. Too many: the oldest one goes.
    put(food, x, y, z) {
        const free = this.list.filter(p => !p.eater);
        if (this.list.length >= MOST) this.remove(free[0] || this.list[0]);
        const mesh = new THREE.Mesh(this.model(food), this.material);
        mesh.castShadow = true;
        mesh.rotation.y = Math.random() * Math.PI * 2;
        mesh.scale.setScalar(1.35);
        mesh.position.set(x, y, z);
        this.scene.add(mesh);
        const piece = { food, mesh, pos: mesh.position, age: 0, left: BITES, bite: 0, look: 0, eater: null, waited: 0, refused: new Set(), held: false };
        this.list.push(piece);
        return piece;
    }

    // Straight into its mouth. Returns what to tell the player, or null when it eats.
    give(mob, food) {
        const name = this.mobs.nameOf(mob);
        if (mob.bubble) return 'IT CANNOT EAT INSIDE A BUBBLE';
        if (mob.eating) return '';
        if (!likes(name, food)) return `A ${name} eats ${menuFor(name)}`.toUpperCase();
        if (mob.full > 0) return `THE ${name.toUpperCase()} IS FULL`;
        if (mob.meal) this.release(mob.meal);
        const turn = mob.mesh.rotation.y, far = this.reach(mob) * 0.9;
        const piece = this.put(food, mob.pos.x + Math.sin(turn) * far, mob.pos.y + 0.05, mob.pos.z + Math.cos(turn) * far);
        piece.held = true;
        mob.panic = 0;
        this.claim(piece, mob);
        this.start(piece);
        return null;
    }

    // From the middle of its feet to its mouth.
    reach(mob) { return mob.mouth || mob.half * 1.2 + 0.4; }

    claim(piece, mob) {
        piece.eater = mob;
        piece.waited = 0;
        mob.meal = piece;
    }

    start(piece) {
        piece.eater.eating = true;
        piece.bite = 0;
    }

    release(piece) {
        const mob = piece.eater;
        piece.eater = null;
        if (!mob || mob.meal !== piece) return;
        mob.meal = null;
        mob.eating = false;
        if (!mob.bird && !mob.headParts?.length) mob.body.rotation.x = 0;
    }

    here(mob) {
        if (mob.bubble || mob.health <= 0 || mob.panic > 0) return false;
        return mob.bird ? mob.visible && !mob.falling && !mob.gone : this.mobs.list.includes(mob);
    }

    wet({ x, y, z }, up = 0) { return this.world.liquidAt(x, y + up, z); }

    // Who gets it? Swimmers only find it in the water, the others only on land.
    findEater(piece) {
        const wet = !!this.wet(piece.pos, 0.05);
        let best = null, least = SEES;
        for (const mob of this.mobs.list) {
            const name = this.mobs.nameOf(mob);
            if (!name || mob.riding || mob.meal || mob.full > 0 || !likes(name, piece.food) || piece.refused.has(mob) || !this.here(mob)) continue;
            const distance = mob.distanceTo(piece.pos);
            if (distance >= least || (distance > 1.6 && wet !== !!mob.inWater)) continue;
            least = distance;
            best = mob;
        }
        if (best || wet || !likes('bird', piece.food)) return best;
        least = BIRD_SEES;
        for (const bird of this.birds.birds) {
            if (bird.away || bird.meal || bird.full > 0 || piece.refused.has(bird) || !this.here(bird)) continue;
            const distance = bird.pos.distanceTo(piece.pos);
            if (distance < least) { least = distance; best = bird; }
        }
        return best;
    }

    update(dt) {
        for (const mob of this.mobs.list) if (mob.full > 0) mob.full -= dt;
        for (const bird of this.birds.birds) if (bird.full > 0) bird.full -= dt;
        for (const piece of [...this.list]) this.updatePiece(piece, dt);
        this.hearts = this.hearts.filter(h => {
            h.life -= dt;
            if (h.life <= 0) { this.scene.remove(h.sprite); return false; }
            h.sprite.position.y += dt * 0.9;
            h.sprite.position.x = h.x + Math.sin(h.life * 5 + h.x) * 0.08;
            h.sprite.scale.setScalar(h.size * Math.min(1, h.life * 3, (h.full - h.life) * 6 + 0.1));
            return true;
        });
    }

    updatePiece(piece, dt) {
        piece.age += dt;
        if (piece.eater && !this.here(piece.eater)) this.release(piece);
        if (!piece.eater && (piece.age > LASTS || piece.held)) { this.remove(piece); return; }
        if (!piece.held && !this.settle(piece, dt)) { this.remove(piece); return; }
        if (!piece.eater) {
            piece.look -= dt;
            if (piece.look > 0) return;
            piece.look = 0.4;
            const mob = this.findEater(piece);
            if (mob) this.claim(piece, mob);
            return;
        }
        const mob = piece.eater, { pos } = piece;
        if (!mob.eating) {
            piece.waited += dt;
            const flat = Math.hypot(mob.pos.x - pos.x, mob.pos.z - pos.z), high = Math.abs(mob.pos.y - pos.y);
            if (mob.bird ? mob.pos.distanceTo(pos) < 0.5 : flat < this.reach(mob) + 0.1 && high < 1.3) this.start(piece);
            else if (piece.waited > PATIENCE) { piece.refused.add(mob); this.release(piece); }
            return;
        }
        piece.left -= dt;
        piece.bite -= dt;
        piece.mesh.scale.setScalar(1.35 * (0.25 + 0.75 * Math.max(0, piece.left / BITES)));
        // Those without a separate head bob with their whole body.
        if (!mob.bird && !mob.headParts?.length) mob.body.rotation.x = 0.16 * Math.abs(Math.sin(piece.left * 7));
        if (piece.bite <= 0) {
            piece.bite = 0.45;
            const parts = FOODS[piece.food].parts;
            this.particles.burst(pos, parts[Math.floor(Math.random() * parts.length)][0], { count: 3, size: 0.45, speed: 2 });
            this.onBite(pos);
        }
        if (piece.left <= 0) this.eaten(piece, mob);
    }

    // Falls when the ground goes away, floats up in water. False when it is lost.
    settle(piece, dt) {
        const { pos } = piece, x = Math.floor(pos.x), z = Math.floor(pos.z);
        if (!this.world.isLoaded(x, z) || pos.y < -60) return false;
        const liquid = this.wet(pos, 0.05);
        if (liquid === 'lava') { this.particles.burst(pos, 0xFF8A00); return false; }
        if (liquid) {
            if (this.wet(pos, 0.2)) pos.y += dt * 0.9;
            const [pushX, pushZ] = this.world.currentAt(pos.x, pos.y, pos.z);
            const nx = pos.x + pushX * dt * 0.6, nz = pos.z + pushZ * dt * 0.6;
            if (!this.world.isSolid(Math.floor(nx), Math.floor(pos.y), Math.floor(nz))) { pos.x = nx; pos.z = nz; }
            return true;
        }
        if (this.block(pos, 0.1)) return false;                 // something was built on top of it
        for (let fall = dt * 7; fall > 0 && !this.block(pos, -0.05); fall -= 0.04) pos.y -= 0.04;
        return true;
    }

    block({ x, y, z }, up) { return boxHitsWorld(this.world, x, y + up, z, 0.02, 0.04); }

    eaten(piece, mob) {
        mob.full = FULL;
        if (!mob.bird) {
            mob.health = mob.maxHealth;
            this.mobs.onVoice(mob);
        } else mob.away = true;
        const top = mob.pos.y + mob.height;
        for (let i = 0; i < 4; i++) {
            const sprite = new THREE.Sprite(this.heart), life = 1 + i * 0.22;
            const x = mob.pos.x + (Math.random() - 0.5) * 0.9;
            sprite.position.set(x, top + 0.1 + Math.random() * 0.3, mob.pos.z + (Math.random() - 0.5) * 0.9);
            this.scene.add(sprite);
            this.hearts.push({ sprite, x, life, full: life, size: 0.26 + Math.random() * 0.12 });
        }
        this.remove(piece);
    }
}
