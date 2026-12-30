import { ACTION_DELAY, CHUNK_BUDGET_MS, REACH } from './config.js';
import { AIR, BLOCKS } from './world/blocks.js';
import { createBlockTextures } from './world/textures.js';
import { World } from './world/world.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { Mobs } from './entities/spawner.js';
import { Particles } from './particles.js';
import { Pickaxe } from './pickaxe.js';
import { Sky } from './sky.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { Toolbar } from './ui/toolbar.js';
import { createSave, downloadSave, readSave } from './save.js';

class Game {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.setPixelRatio(devicePixelRatio);
        this.renderer.setSize(innerWidth, innerHeight);
        this.renderer.shadowMap.enabled = true;
        document.body.appendChild(this.renderer.domElement);
        window.addEventListener('resize', () => this.resize());

        const textures = createBlockTextures();
        this.world = new World(this.scene, textures);
        this.sky = new Sky(this.scene, this.world);
        this.player = new Player(this.scene, this.camera, this.world);
        this.pickaxe = new Pickaxe(this.camera);
        this.mobs = new Mobs(this.scene, this.world);
        this.particles = new Particles(this.scene);
        this.hud = new Hud();
        this.toolbar = new Toolbar(textures, block => this.hud.setBlock(block.label));
        this.input = new Input();
        this.menu = new Menu({
            onPlay: () => this.input.capture(),
            onNew: () => this.newWorld(),
            onSave: () => this.save(),
            onLoad: text => this.load(text)
        });
        this.connect();

        this.time = 0;
        this.cooldown = 0;
        this.lastFrame = performance.now();
        this.restart();
        requestAnimationFrame(() => this.frame());
    }

    connect() {
        const { input, player, hud, menu, toolbar } = this;
        input.onAction = action => this.act(action);
        input.onFly = () => player.setFlying(!player.flying);
        input.onSelect = i => toolbar.select(i);
        input.onScroll = step => toolbar.scroll(step);
        input.onLockChange = locked => {
            if (locked) { menu.hide(); menu.message(); } else menu.show();
        };
        player.onHealth = kind => {
            hud.setHealth(player.health);
            if (kind !== 'reset') hud.flash(kind);
        };
        player.onFlying = flying => hud.setFlying(flying);
        player.onDeath = () => { this.dead = true; };
    }

    // --- Starting, saving, loading ---
    newWorld() {
        const random = () => Math.floor(Math.random() * 100000);
        this.world.setSeed({ x: random(), z: random() });
        this.world.edits = new Map();
        this.world.noTrees = new Set();
        this.restart();
        this.menu.message('NEW WORLD - CLICK TO PLAY', 'good');
    }

    // Starts over in the current world. Everything that was built stays.
    restart(saved = null) {
        this.dead = false;
        this.mobs.clear();
        this.particles.clear();
        this.world.unloadAll();
        this.world.update(saved ? saved.x : 0, saved ? saved.z : 0);
        this.player.reset();
        if (saved) {
            this.player.pos.set(saved.x, saved.y, saved.z);
            this.player.setLook(saved.yaw, saved.pitch);
            this.player.health = saved.health;
            this.player.onHealth('reset');
            this.player.unstick();
        }
        this.mobs.populate(this.player);
        this.hud.setBunnies(this.mobs.bunnyCount);
        this.sky.update(1, this.player.eye);
        this.world.updateLamps(1, this.player.eye);
    }

    save() {
        downloadSave(createSave(this.world, this.player));
        this.menu.message('WORLD SAVED - CLICK TO PLAY', 'good');
    }

    load(text) {
        let data;
        try {
            data = readSave(text);
        } catch (err) {
            console.error(err);
            this.menu.message('COULD NOT LOAD THAT FILE', 'error');
            return;
        }
        this.world.setSeed(data.seed);
        this.world.edits = data.edits;
        this.world.noTrees = data.noTrees;
        this.restart(data.player);
        this.menu.message('WORLD LOADED - CLICK TO PLAY', 'good');
    }

    gameOver() {
        this.restart();
        this.menu.message('GAME OVER - CLICK TO TRY AGAIN', 'error');
        this.menu.show();
        this.input.free();
    }

    // --- Mining, attacking, building ---
    act(action) {
        if (action === 'mine') this.pickaxe.swing();
        if (this.cooldown > 0) return;
        this.cooldown = ACTION_DELAY;

        const eye = this.player.eye;
        const look = this.player.lookDirection;
        const block = this.world.raycast(eye, look, REACH.block);
        if (action === 'place') {
            if (block) this.place(block);
            return;
        }
        // A creature can only be hit when no block is in the way.
        const target = this.mobs.raycast(eye, look, Math.min(REACH.mob, block ? block.distance : Infinity));
        if (target) this.attack(target, look);
        else if (block) this.mine(block, eye.addScaledVector(look, block.distance));
    }

    attack({ mob, point }, look) {
        this.particles.burst(point, mob.particleColor);
        if (mob.hit(look, 10, 5)) {
            this.mobs.remove(mob);
            mob.onDeath(this.player);
        }
    }

    mine({ x, y, z, id }, point) {
        this.particles.burst(point, BLOCKS[id].color);
        this.world.set(x, y, z, AIR);
    }

    place({ x, y, z, normal }) {
        const bx = x + normal[0], by = y + normal[1], bz = z + normal[2];
        if (this.world.get(bx, by, bz) !== AIR) return;
        if (this.player.overlapsBlock(bx, by, bz) || this.mobs.overlapsBlock(bx, by, bz)) return;
        this.world.set(bx, by, bz, this.toolbar.block.id);
    }

    // --- Loop ---
    frame() {
        requestAnimationFrame(() => this.frame());
        const now = performance.now();
        const real = (now - this.lastFrame) / 1000;
        this.lastFrame = now;
        this.hud.frame(real);
        if (this.input.enabled) this.update(Math.min(real, 0.1));
        this.world.update(this.player.pos.x, this.player.pos.z, CHUNK_BUDGET_MS);
        this.renderer.render(this.scene, this.camera);
    }

    update(dt) {
        this.time += dt;
        this.cooldown -= dt;
        if (this.input.mine) this.act('mine');
        if (this.input.place) this.act('place');
        this.player.update(dt, this.input);
        this.world.update(this.player.pos.x, this.player.pos.z, CHUNK_BUDGET_MS);
        if (!this.dead) this.mobs.update(dt, this.player, this.time);
        if (this.dead) return this.gameOver();

        this.particles.update(dt);
        this.pickaxe.update(dt, this.input.mine);
        const eye = this.player.eye;
        this.sky.update(dt, eye);
        this.world.updateLamps(dt, eye);
        this.hud.setBunnies(this.mobs.bunnyCount);
    }

    resize() {
        this.camera.aspect = innerWidth / innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(innerWidth, innerHeight);
    }
}

// Reachable from the browser console, handy when debugging.
window.pimcraft = new Game();
