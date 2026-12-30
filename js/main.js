import { ACTION_DELAY, CHUNK_BUDGET_MS, POWERUPS, REACH, START_OF_DAY } from './config.js';
import { AIR, BLOCKS } from './world/blocks.js';
import { createBlockTextures } from './world/textures.js';
import { Audio } from './audio.js';
import { World } from './world/world.js';
import { Input } from './input.js';
import { GamepadReader } from './gamepad.js';
import { Player } from './player.js';
import { Mobs } from './entities/spawner.js';
import { Particles } from './particles.js';
import { PowerUps } from './powerups.js';
import { Projectiles } from './projectiles.js';
import { WeaponRack } from './weapons.js';
import { Sky } from './sky.js';
import { Quality } from './quality.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { Toolbar } from './ui/toolbar.js';
import { createSave, downloadSave, readSave } from './save.js';

class Game {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 1000);
        this.titleCamera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.renderer.setSize(innerWidth, innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.body.appendChild(this.renderer.domElement);
        window.addEventListener('resize', () => this.resize());

        const textures = createBlockTextures();
        this.world = new World(this.scene, textures);
        this.sky = new Sky(this.scene, this.world);
        this.quality = new Quality(this.renderer, this.sky.sun);
        this.player = new Player(this.scene, this.camera, this.world);
        this.projectiles = new Projectiles(this.scene, this.world);
        this.mobs = new Mobs(this.scene, this.world, this.projectiles);
        this.powerups = new PowerUps(this.scene, this.world);
        this.particles = new Particles(this.scene);
        this.hud = new Hud();
        this.audio = new Audio();
        this.weapons = new WeaponRack(this.camera, weapon => this.hud.setWeapon(weapon.label));
        this.toolbar = new Toolbar(textures, block => this.hud.setBlock(block.label));
        this.input = new Input();
        this.menu = new Menu({
            onPlay: () => this.input.capture(),
            onNew: () => this.newWorld(),
            onSave: () => this.save(),
            onLoad: text => this.load(text),
            onMusic: () => this.audio.toggleMusic(),
            onSound: () => this.audio.toggleSound()
        });
        this.gamepad = new GamepadReader(this.input, this.menu);
        this.connect();

        // A thin frame around the block you are pointing at.
        this.outline = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
            new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }));
        this.outline.visible = false;
        this.scene.add(this.outline);

        this.time = 0;
        this.titleTime = 0;
        this.setTitle(true);
        this.useCooldown = 0;
        this.placeCooldown = 0;
        this.lastFrame = performance.now();
        this.restart();
        requestAnimationFrame(() => this.frame());
    }

    connect() {
        const { input, player, hud, menu, toolbar, weapons, mobs, powerups, projectiles, gamepad, audio } = this;
        audio.onChange = () => menu.setAudio(audio.music, audio.sound);
        audio.onChange();
        input.onAudio = which => {
            if (which === 'music') audio.toggleMusic(); else audio.toggleSound();
            hud.toast(which === 'music' ? `MUSIC ${audio.music ? 'ON' : 'OFF'}` : `SOUND ${audio.sound ? 'ON' : 'OFF'}`);
        };
        input.onFly = () => player.setFlying(!player.flying);
        input.onSelect = i => { toolbar.select(i); audio.play('select'); };
        input.onScroll = step => { toolbar.scroll(step); audio.play('select'); };
        input.onWeapon = step => { weapons.step(step); audio.play('select'); };
        input.onPlaying = playing => {
            audio.start();
            if (playing) {
                this.setTitle(false);
                menu.hide();
                menu.message();
            } else menu.show();
        };
        gamepad.onConnect = () => {
            menu.padConnected();
            hud.toast('CONTROLLER CONNECTED');
        };
        player.onHealth = kind => {
            hud.setHealth(player.health);
            if (kind !== 'reset') { hud.flash(kind); audio.play(kind); }
            if (kind === 'hurt') gamepad.rumble(0.7, 200);
        };
        player.onFlying = flying => hud.setFlying(flying);
        player.onDeath = () => { this.dead = true; };
        player.onMove = kind => audio.play(kind);
        powerups.onPickup = kind => {
            hud.toast(kind.message);
            if (!kind.food) audio.play('boost');
        };
        projectiles.onFire = (kind, at) => audio.play({ carrot: 'shoot', bomb: 'throw', fireball: 'fire' }[kind], at);
        projectiles.onHitMob = (shot, mob, point) => this.strike(mob, shot.weapon, shot.velocity.clone().normalize(), point);
        projectiles.onEnd = (shot, point) => {
            if (shot.kind === 'bomb') this.explode(point, shot.weapon);
            else this.particles.burst(point, shot.kind === 'fireball' ? 0xFF8A00 : 0xFF8C00);
        };
        mobs.onKing = () => {
            hud.toast('THE BUNNY KING IS COMING!');
            audio.play('king');
        };
        mobs.onSlam = pos => {
            audio.play('smash', pos);
            for (let i = 0; i < 6; i++) {
                const angle = i / 6 * Math.PI * 2;
                this.particles.burst(new THREE.Vector3(pos.x + Math.cos(angle) * 2, pos.y + 0.2, pos.z + Math.sin(angle) * 2), 0xB9A27C);
            }
            gamepad.rumble(0.4, 150);
        };
        mobs.onKill = mob => this.killed(mob);
    }

    // --- Starting, saving, loading ---
    newWorld() {
        const random = () => Math.floor(Math.random() * 100000);
        this.world.setSeed({ x: random(), z: random() });
        this.world.edits = new Map();
        this.world.noTrees = new Set();
        this.sky.clock = START_OF_DAY;
        this.restart();
        this.setTitle(true);
        this.menu.message('A NEW WORLD IS READY', 'good');
    }

    // Starts over in the current world. Everything that was built stays.
    restart(saved = null) {
        this.dead = false;
        this.mobs.clear();
        this.particles.clear();
        this.projectiles.clear();
        this.powerups.clear();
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
        this.updateHud();
        this.sky.update(1, this.player.eye);
        this.world.updateLamps(1, this.player.eye);
    }

    save() {
        downloadSave(createSave(this.world, this.player));
        this.menu.message('WORLD SAVED', 'good');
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
        this.menu.message('WORLD LOADED', 'good');
    }

    gameOver() {
        this.audio.play('dead');
        this.restart();
        this.menu.message('GAME OVER - TRY AGAIN?', 'error');
        this.menu.show();
        this.input.stop();
    }

    // --- Weapons ---
    use() {
        const weapon = this.weapons.current;
        this.useCooldown = weapon.cooldown;
        this.weapons.swing();
        if (weapon.kind === 'melee' || weapon.kind === 'smash') this.audio.play('swing');

        const eye = this.player.eye;
        const look = this.player.lookDirection;
        if (weapon.kind === 'shoot' || weapon.kind === 'throw') {
            const kind = weapon.kind === 'shoot' ? 'carrot' : 'bomb';
            const aim = look.clone();
            if (kind === 'bomb') aim.y += 0.25;
            const from = eye.addScaledVector(look, 0.4);
            from.y -= 0.1;
            this.projectiles.fire(kind, from, aim, weapon.speed, { owner: 'player', weapon });
            return;
        }

        // A creature can only be hit when no block is in the way.
        const block = this.world.raycast(eye, look, REACH);
        const target = this.mobs.raycast(eye, look, Math.min(weapon.reach, block ? block.distance : Infinity));
        if (weapon.kind === 'smash') {
            const distance = target ? target.distance : Math.min(block ? block.distance : Infinity, 3);
            const point = eye.addScaledVector(look, distance);
            this.particles.burst(point, 0xF2B90F);
            this.audio.play('smash', point);
            this.mobs.hurtAround(point, weapon.radius, this.power(weapon), weapon.push, weapon.up);
        } else if (target) {
            this.strike(target.mob, weapon, look, target.point);
        } else if (block && weapon.kind === 'tool') {
            this.mine(block, eye.addScaledVector(look, block.distance));
        }
    }

    power(weapon) { return weapon.damage * (this.player.boosts.power > 0 ? 2 : 1); }

    strike(mob, weapon, direction, point) {
        this.particles.burst(point, mob.particleColor);
        this.audio.play('hit', point);
        this.mobs.hurt(mob, this.power(weapon), direction, weapon.push, weapon.up);
    }

    // Bombs clear blocks in a small ball, hurt creatures, and sting if you stand close.
    explode(point, weapon) {
        const radius = 2.5;
        this.audio.play('explode', point);
        for (const color of [0xFFF3B0, 0xFF8A00, 0xFFFFFF, 0xD22B2B]) this.particles.burst(point, color);
        const cx = Math.floor(point.x), cy = Math.floor(point.y), cz = Math.floor(point.z);
        for (let x = cx - 3; x <= cx + 3; x++) {
            for (let y = cy - 3; y <= cy + 3; y++) {
                for (let z = cz - 3; z <= cz + 3; z++) {
                    if (Math.hypot(x + 0.5 - point.x, y + 0.5 - point.y, z + 0.5 - point.z) > radius) continue;
                    if (this.world.get(x, y, z) !== AIR) this.world.set(x, y, z, AIR);
                }
            }
        }
        this.mobs.hurtAround(point, radius + 1.5, this.power(weapon), weapon.push, weapon.up);
        const body = this.player.eye;
        body.y -= 0.8;
        if (body.distanceTo(point) < radius + 0.5) this.player.damage(15, point);
    }

    killed(mob) {
        const { x, y, z } = mob.pos;
        this.particles.burst(new THREE.Vector3(x, y + mob.height / 2, z), mob.particleColor);
        this.audio.play(mob === this.lastBoss ? 'victory' : 'kill', mob.pos);
        mob.onDeath(this.player);
        if (mob === this.lastBoss) {
            this.hud.toast('YOU BEAT THE BUNNY KING!');
            ['heart', 'heart', 'shield', 'power'].forEach((name, i) => {
                const angle = i / 4 * Math.PI * 2;
                this.powerups.drop(name, x + Math.cos(angle) * 1.5, y + 0.5, z + Math.sin(angle) * 1.5, 60);
            });
        } else if (Math.random() < POWERUPS.dropChance) {
            this.powerups.drop(this.powerups.randomName(this.player.health), x, y + 0.5, z, 30);
        }
    }

    // --- Mining and building ---
    mine({ x, y, z, id }, point) {
        this.particles.burst(point, BLOCKS[id].color);
        this.audio.play('mine', point, 0.7 + id % 7 * 0.12);
        this.world.set(x, y, z, AIR);
    }

    build() {
        this.placeCooldown = ACTION_DELAY;
        const block = this.world.raycast(this.player.eye, this.player.lookDirection, REACH);
        if (block) this.place(block);
    }

    place({ x, y, z, normal }) {
        const bx = x + normal[0], by = y + normal[1], bz = z + normal[2];
        if (this.world.get(bx, by, bz) !== AIR) return;
        if (this.player.overlapsBlock(bx, by, bz) || this.mobs.overlapsBlock(bx, by, bz)) return;
        this.world.set(bx, by, bz, this.toolbar.block.id);
        this.audio.play('place');
    }

    // --- Loop ---
    frame() {
        requestAnimationFrame(() => this.frame());
        const now = performance.now();
        const real = (now - this.lastFrame) / 1000;
        this.lastFrame = now;
        this.hud.frame(real);
        this.quality.frame(real);
        this.gamepad.update(Math.min(real, 0.1));
        if (this.input.enabled) this.update(Math.min(real, 0.1));
        this.world.update(this.player.pos.x, this.player.pos.z, CHUNK_BUDGET_MS);
        if (this.title) this.outline.visible = false;
        if (this.title) this.turnTitleCamera(Math.min(real, 0.1));
        this.renderer.render(this.scene, this.title ? this.titleCamera : this.camera);
    }

    setTitle(title) {
        this.title = title;
        this.menu.setTitle(title);
    }

    // Circles slowly above the place where the player will start.
    turnTitleCamera(dt) {
        this.titleTime += dt;
        const { x, y, z } = this.player.pos;
        const angle = this.titleTime * 0.06;
        const height = Math.max(y, this.world.terrain.height(Math.floor(x), Math.floor(z))) + 13;
        this.titleCamera.position.set(x + Math.sin(angle) * 20, height + Math.sin(angle * 2.3) * 1.5, z + Math.cos(angle) * 20);
        this.titleCamera.lookAt(x, height - 9, z);
        this.sky.update(dt, this.titleCamera.position);
    }

    update(dt) {
        this.time += dt;
        this.useCooldown -= dt;
        this.placeCooldown -= dt;
        const { input, player } = this;
        const using = input.takeUse();
        if (using && this.useCooldown <= 0) this.use();
        if (input.takePlace() && this.placeCooldown <= 0) this.build();

        player.update(dt, input);
        this.world.update(player.pos.x, player.pos.z, CHUNK_BUDGET_MS);
        if (!this.dead) this.mobs.update(dt, player, this.time);
        if (!this.dead) this.projectiles.update(dt, this.mobs, player);
        if (this.dead) return this.gameOver();

        this.powerups.update(dt, player);
        this.particles.update(dt);
        const speed = player.onGround ? Math.hypot(player.velocity.x, player.velocity.z) : 0;
        this.weapons.update(dt, using, speed);
        const eye = player.eye;
        const aimed = this.world.raycast(eye, player.lookDirection, REACH);
        this.outline.visible = aimed !== null;
        if (aimed) this.outline.position.set(aimed.x + 0.5, aimed.y + 0.5, aimed.z + 0.5);
        this.sky.update(dt, eye);
        this.world.updateLamps(dt, eye);
        this.audio.update(eye, this.sky.darkness);
        this.updateHud();
    }

    updateHud() {
        const boss = this.mobs.king;
        this.lastBoss = boss;
        this.hud.setBunnies(this.mobs.bunnyCount, this.mobs.untilKing);
        this.hud.setBoosts(this.player.boosts);
        this.hud.setBoss(boss);
    }

    resize() {
        for (const camera of [this.camera, this.titleCamera]) {
            camera.aspect = innerWidth / innerHeight;
            camera.updateProjectionMatrix();
        }
        this.renderer.setSize(innerWidth, innerHeight);
    }
}

// Reachable from the browser console, handy when debugging.
window.pimcraft = new Game();
