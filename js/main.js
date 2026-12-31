import { ACTION_DELAY, CHUNK_BUDGET_MS, PLAYER, POWERUPS, REACH, START_OF_DAY } from './config.js';
import { AIR, BLOCKS } from './world/blocks.js';
import { alsoRemoved, plan, toggledDoor } from './world/placing.js';
import { Liquids } from './world/liquids.js';
import { bodyInBlock } from './world/physics.js';
import { animateLiquids, createBlockTextures } from './world/textures.js';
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
import { Inventory } from './ui/inventory.js';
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
        this.renderer.shadowMap.autoUpdate = false;     // see frame()
        this.shadowAge = 1;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.body.appendChild(this.renderer.domElement);
        window.addEventListener('resize', () => this.resize());

        const textures = createBlockTextures();
        this.world = new World(this.scene, textures);
        this.liquids = new Liquids(this.world);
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
            onSound: () => this.audio.toggleSound(),
            onMusicVolume: v => this.audio.setMusicVolume(v),
            onSoundVolume: v => { this.audio.setSoundVolume(v); this.audio.play('select'); }
        });
        this.inventory = new Inventory(textures, block => this.toolbar.take(block.name), () => this.closeInventory());
        this.gamepad = new GamepadReader(this.input, this.menu, this.inventory);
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
        audio.onChange = () => menu.setAudio(audio);
        audio.onChange();
        input.onAudio = which => {
            if (which === 'music') audio.toggleMusic();
            else if (which === 'sound') audio.toggleSound();
            else audio.setMusicVolume(Math.round((audio.music ? audio.musicVolume : 0) * 10 + (which === 'louder' ? 1 : -1)) / 10);
            hud.toast(which === 'sound' ? `SOUND ${audio.sound ? 'ON' : 'OFF'}`
                : `MUSIC ${audio.music ? Math.round(audio.musicVolume * 100) + '%' : 'OFF'}`);
        };
        input.onInventory = () => this.toggleInventory();
        input.onEscape = () => {
            if (!this.inventory.open) return;
            this.inventory.hide();
            menu.show();
        };
        input.onPick = () => {
            const hit = this.world.raycast(player.eye, player.lookDirection, REACH);
            if (hit) { toolbar.take(BLOCKS[hit.id].item); audio.play('select'); }
        };
        this.world.onSizzle = (x, y, z) => {
            const at = new THREE.Vector3(x + 0.5, y + 1, z + 0.5);
            audio.play('sizzle', at);
            this.particles.burst(at, 0xDDDDDD);
        };
        input.onFly = () => player.setFlying(!player.flying);
        input.onSelect = i => { toolbar.select(i); audio.play('select'); };
        input.onScroll = step => { toolbar.scroll(step); audio.play('select'); };
        input.onWeapon = step => { weapons.step(step); audio.play('select'); };
        input.onPlaying = playing => {
            audio.start();
            if (playing) {
                this.inventory.hide();
                this.setTitle(false);
                menu.hide();
                menu.message();
            } else if (this.wantInventory) this.inventory.show();
            else menu.show();
            this.wantInventory = false;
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
        this.liquids.clear();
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
        this.world.setSeed(data.seed, data.generation);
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

    // --- Inventory: the game pauses while it is open ---
    toggleInventory() {
        if (this.inventory.open) { this.closeInventory(); return; }
        if (!this.input.enabled) return;
        this.wantInventory = true;
        this.usedPad = this.input.padPlaying;
        this.input.stop();
    }

    closeInventory() {
        this.inventory.hide();
        if (this.usedPad) { this.input.playWithPad(); return; }
        this.input.capture();
        // If the browser does not give the mouse back, the menu is the way in.
        setTimeout(() => { if (!this.input.enabled && !this.inventory.open) this.menu.show(); }, 400);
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
        } else if (weapon.kind === 'tool') {
            if (weapon.mines === 'liquid') this.scoop(eye, look, block);
            else if (block) this.mine(block, weapon.mines);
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
                    const id = this.world.get(x, y, z);
                    if (id !== AIR && !BLOCKS[id].liquid) this.dig(x, y, z);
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
    // Takes away one block and whatever was attached to it.
    dig(x, y, z) {
        const id = this.world.get(x, y, z);
        if (id === AIR || BLOCKS[id].liquid) return;
        const more = alsoRemoved(this.world, x, y, z, id);
        this.world.set(x, y, z, AIR);
        for (const [ax, ay, az] of more) if (this.world.get(ax, ay, az) !== AIR) this.world.set(ax, ay, az, AIR);
    }

    mine(hit, how) {
        const { x, y, z, id, normal, point } = hit;
        const block = BLOCKS[id];
        this.particles.burst(point, block.color);
        if (how === 'tree' && block.log && this.fell(x, y, z, id)) return;
        this.audio.play('mine', point, 0.7 + id % 7 * 0.12);

        const wide = how === 'wide' || (how === 'soft' && block.soft);
        if (!wide) { this.dig(x, y, z); return; }
        // Three by three, flat against the side you are looking at.
        for (let a = -1; a <= 1; a++) {
            for (let b = -1; b <= 1; b++) {
                const bx = x + (normal[0] ? 0 : a), by = y + (normal[1] ? 0 : normal[0] ? a : b), bz = z + (normal[2] ? 0 : b);
                const other = this.world.get(bx, by, bz);
                if (other !== AIR && (how === 'wide' || BLOCKS[other].soft)) this.dig(bx, by, bz);
            }
        }
    }

    // Cuts down a whole tree. Only works on trunks with leaves, never on a log house.
    fell(x, y, z, id) {
        const { world } = this;
        let top = y, bottom = y;
        while (world.get(x, top + 1, z) === id) top++;
        while (world.get(x, bottom - 1, z) === id) bottom--;
        const leaves = [];
        for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
                for (let ly = top - 1; ly <= top + 3; ly++) {
                    if (BLOCKS[world.get(x + dx, ly, z + dz)]?.name === 'leaves') leaves.push([x + dx, ly, z + dz]);
                }
            }
        }
        if (leaves.length < 8) return false;
        for (let ty = bottom; ty <= top; ty++) this.dig(x, ty, z);
        for (const leaf of leaves) this.dig(...leaf);
        const at = new THREE.Vector3(x + 0.5, top, z + 0.5);
        for (let i = 0; i < 5; i++) this.particles.burst(at, i % 2 ? 0x3A7D31 : 0x6B4A35);
        this.audio.play('chop', at);
        return true;
    }

    // The bucket takes water or lava away.
    scoop(eye, look, block) {
        const hit = this.world.raycast(eye, look, block ? Math.min(REACH, block.distance) : REACH, true);
        if (!hit || !BLOCKS[hit.id].liquid) return;
        this.world.set(hit.x, hit.y, hit.z, AIR);
        this.particles.burst(hit.point, BLOCKS[hit.id].color);
        this.audio.play('splash', hit.point);
    }

    build() {
        this.placeCooldown = ACTION_DELAY;
        const hit = this.world.raycast(this.player.eye, this.player.lookDirection, REACH);
        if (!hit) return;
        if (BLOCKS[hit.id].kind === 'door') {
            this.placeCooldown = 0.4;
            this.change(toggledDoor(hit), 'door');
            return;
        }
        const wanted = plan(this.world, this.toolbar.block, hit, this.player.yawObject.rotation.y);
        if (typeof wanted === 'string') { this.hud.toast(wanted); return; }
        this.change(wanted, this.toolbar.block.liquid ? 'splash' : 'place');
    }

    // Puts blocks in the world, unless somebody is standing there.
    change(cells, sound) {
        const { player, mobs } = this;
        const blocked = cells.some(({ x, y, z, id }) => bodyInBlock(BLOCKS[id], x, y, z, player.pos, PLAYER.radius, PLAYER.height)
            || mobs.list.some(m => bodyInBlock(BLOCKS[id], x, y, z, m.pos, m.half, m.height)));
        if (blocked) return;
        for (const { x, y, z, id } of cells) this.world.set(x, y, z, id);
        const { x, y, z } = cells[0];
        this.audio.play(sound, new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5));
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
        // Shadows are the most work of all, and 30 times a second looks just as good.
        this.shadowAge += real;
        if (this.shadowAge > 1 / 32) {
            this.shadowAge = 0;
            this.renderer.shadowMap.needsUpdate = true;
        }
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
        animateLiquids(this.titleTime);
        const { x, y, z } = this.player.pos;
        const angle = this.titleTime * 0.06;
        const height = Math.max(y, this.world.terrain.surface(Math.floor(x), Math.floor(z))) + 13;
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
        this.liquids.update(dt);
        animateLiquids(this.time);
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
        if (aimed) this.frameBlock(aimed);
        this.sky.update(dt, eye);
        this.world.updateLamps(dt, eye, 0.45 + 0.55 * Math.max(this.sky.night, this.sky.darkness));
        this.audio.update(eye, this.sky.darkness);
        this.updateHud();
    }

    // Fits the frame around the whole block, or around a door or torch.
    frameBlock({ x, y, z, id }) {
        const boxes = BLOCKS[id].boxes || [[0, 0, 0, 1, 1, 1]];
        const low = [0, 1, 2].map(i => Math.min(...boxes.map(b => b[i])));
        const high = [3, 4, 5].map(i => Math.max(...boxes.map(b => b[i])));
        this.outline.position.set(x + (low[0] + high[0]) / 2, y + (low[1] + high[1]) / 2, z + (low[2] + high[2]) / 2);
        this.outline.scale.set(high[0] - low[0], high[1] - low[1], high[2] - low[2]);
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
