import { PHONE, DIFFICULTY, ACTION_DELAY, BUILD_REACH, CHUNK_BUDGET_MS, GAME_SELECTOR, MOBS, PLAYER, POWERUPS, REACH, SHADOWS_PER_SECOND, START_OF_DAY } from './config.js';
import { AIR, BLOCKS, ID, aimOf } from './world/blocks.js';
import { BIOMES } from './world/terrain.js';
import { SEASONS, SEASON_NAMES } from './world/seasons.js';
import { Weather } from './weather.js';
import { Birds } from './birds.js';
import { alsoRemoved, middleOf, plan, switched, toggled, facing } from './world/placing.js';
import { Liquids } from './world/liquids.js';
import { bodyInBlock } from './world/physics.js';
import { animateLiquids, createBlockTextures } from './world/textures.js';
import { Audio } from './audio.js';
import { World } from './world/world.js';
import { Input } from './input.js';
import { GamepadReader } from './gamepad.js';
import { TouchControls, fillScreen } from './touch.js';
import { Player } from './player.js';
import { Mobs } from './entities/spawner.js';
import { Particles } from './particles.js';
import { PowerUps } from './powerups.js';
import { Projectiles } from './projectiles.js';
import { WeaponRack } from './weapons.js';
import { Sky } from './sky.js';
import { Tnt } from './tnt.js';
import { History } from './history.js';
import { Hook } from './hook.js';
import { Wagons } from './wagons.js';
import { Springs } from './springs.js';
import { Elevators } from './elevator.js';
import { Turntables } from './turntable.js';
import { SPINS } from './world/machines.js';
import { Feeding } from './feeding.js';
import { eatersOf } from './world/food.js';
import { Bubbles } from './bubbles.js';
import { Fireworks, Sparks } from './fireworks.js';
import { Quality } from './quality.js';
import { Inventory } from './ui/inventory.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { Toolbar } from './ui/toolbar.js';
import { createSave, downloadSave, readSave } from './save.js';

const KEPT = 'pimcraft-world';             // where a phone keeps the world you are in
const VIEW = 75;                          // degrees up and down
const LIGHTER_REACH = 45;
const MORNING = 0.03;                     // just after sunrise
const FIGHTS = ['one', 'tree', 'soft', 'wide'];    // tools that also hit creatures
const IN_WATER = ['fish', 'turtle'];      // animals you can put straight into water

class Game {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(VIEW, innerWidth / innerHeight, 0.05, 1000);
        this.titleCamera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, powerPreference: 'high-performance' });
        this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.renderer.setSize(innerWidth, innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.autoUpdate = false;     // see frame()
        this.shadowAge = 1;
        this.renderer.shadowMap.type = PHONE ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
        document.body.appendChild(this.renderer.domElement);
        window.addEventListener('resize', () => this.resize());
        // Some phones only know their new size a moment after turning.
        window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 350));

        const textures = createBlockTextures();
        this.world = new World(this.scene, textures);
        this.liquids = new Liquids(this.world);
        this.history = new History(this.world);
        this.tnt = new Tnt(this.scene, this.world, textures);
        this.sky = new Sky(this.scene, this.world);
        this.weather = new Weather(this.scene, this.world);
        this.birds = new Birds(this.scene, this.world);
        this.quality = new Quality(this.renderer, this.sky.sun, this.world);
        this.player = new Player(this.scene, this.camera, this.world);
        this.hook = new Hook(this.scene, this.world, this.player);
        this.projectiles = new Projectiles(this.scene, this.world);
        this.mobs = new Mobs(this.scene, this.world, this.projectiles);
        this.mobs.sky = this.birds;
        this.powerups = new PowerUps(this.scene, this.world);
        this.particles = new Particles(this.scene);
        this.sparks = new Sparks(this.scene);
        this.flames = new Sparks(this.scene, { max: 700, glow: false });
        this.mobs.sparks = this.flames;
        this.fireworks = new Fireworks(this.world, this.sparks);
        this.bubbles = new Bubbles(this.scene, this.world, this.mobs);
        this.feeding = new Feeding(this.scene, this.world, this.mobs, this.birds, this.particles);
        this.wagons = new Wagons(this.scene, this.world, this.mobs, this.player);
        this.wagons.feeding = this.feeding;
        this.springs = new Springs(this.scene);
        this.elevators = new Elevators(this.scene, this.world, this.player, this.mobs);
        this.turntables = new Turntables(this.scene, this.world, this.player, this.mobs);
        this.bucket = null;             // what is in it: 'water', 'lava' or nothing
        this.hud = new Hud();
        this.audio = new Audio();
        this.weapons = new WeaponRack(this.camera, tool => this.hud.setWeapon(tool));
        this.toolbar = new Toolbar(textures, block => this.hud.setBlock(block, textures));
        this.input = new Input();
        this.menu = new Menu({
            onPlay: () => this.play(),
            onNew: () => this.newWorld(),
            onSave: () => this.save(),
            onLoad: text => this.load(text),
            onMusic: () => this.audio.toggleMusic(),
            onSound: () => this.audio.toggleSound(),
            onMode: () => this.switchMode(),
            onDifficulty: () => this.nextDifficulty(),
            onSeason: () => this.setSeason(SEASON_NAMES[(SEASON_NAMES.indexOf(this.season) + 1) % SEASON_NAMES.length]),
            onMusicVolume: v => this.audio.setMusicVolume(v),
            onTrack: () => this.audio.nextTrack(),
            onGuide: () => this.openGuide(),
            onExit: () => this.exit(),
            onSoundVolume: v => { this.audio.setSoundVolume(v); this.audio.play('select'); }
        });
        this.inventory = new Inventory(textures, {
            onTake: block => {
                this.toolbar.take(block.name);
                this.showBlock(block);
            },
            onTool: index => {
                this.weapons.select(index);
                this.hud.showName(this.weapons.current.label, this.weapons.current.help);
            },
            onClose: () => this.closeInventory(),
            onSlot: step => { this.toolbar.scroll(step); this.audio.play('select'); },
            onMove: () => this.audio.play('select'),
            isBuild: () => this.build
        });
        this.touch = new TouchControls(this.input);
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
        this.titleHeight = null;
        this.setTitle(true);
        this.useCooldown = 0;
        this.placeCooldown = 0;
        this.lastFrame = performance.now();
        this.build = this.rememberedMode();
        this.setSeason(this.rememberedSeason());
        this.setDifficulty(this.rememberedDifficulty());
        this.resize();
        if (!this.continueWorld()) this.restart();
        this.world.warmUp(() => this.renderer.compile(this.scene, this.camera));
        requestAnimationFrame(() => this.frame());
    }

    play() {
        if (!this.input.touch) {
            this.menu.message('STARTING...');
            this.input.capture();
            return;
        }
        fillScreen();
        this.input.playWithPad();
        setTimeout(() => { if (innerHeight > innerWidth) this.hud.toast('TURN YOUR PHONE TO SEE MORE'); }, 1200);
    }

    // --- Phones close pages you are not looking at, so there the world is remembered ---
    keepWorld() {
        if (!PHONE) return;
        try { localStorage.setItem(KEPT, JSON.stringify(this.describe())); } catch { /* too big, or not allowed */ }
    }

    continueWorld() {
        let kept = null;
        try { kept = PHONE && localStorage.getItem(KEPT); } catch { /* starts with a new one */ }
        return !!kept && this.load(kept, 'WELCOME BACK');
    }

    connect() {
        const { input, player, hud, menu, toolbar, weapons, mobs, powerups, projectiles, gamepad, audio } = this;
        audio.onChange = () => menu.setAudio(audio);
        audio.onChange();
        input.onAudio = which => {
            if (which === 'music') audio.toggleMusic();
            else if (which === 'sound') audio.toggleSound();
            else if (which === 'track') {
                audio.nextTrack();
                hud.toast(`MUSIC: ${audio.trackLabel.toUpperCase()}`);
                return;
            }
            else audio.setMusicVolume(Math.round((audio.music ? audio.musicVolume : 0) * 10 + (which === 'louder' ? 1 : -1)) / 10);
            hud.toast(which === 'sound' ? `SOUND ${audio.sound ? 'ON' : 'OFF'}`
                : `MUSIC ${audio.music ? Math.round(audio.musicVolume * 100) + '%' : 'OFF'}`);
        };
        input.onInventory = () => this.toggleInventory();
        input.onGuide = () => this.openGuide();
        input.onEscape = () => {
            if (!this.inventory.open) return;
            this.inventory.hide();
            menu.show();
        };
        input.onPick = () => {
            const hit = this.world.raycast(player.eye, player.lookDirection, this.reach);
            if (hit) { toolbar.take(BLOCKS[hit.id].item); nameBlock(); }
        };
        input.onUndo = () => {
            if (!this.build) { hud.toast('UNDO WORKS IN BUILD MODE'); return; }
            const count = this.history.undo();
            hud.toast(count ? `${count} BLOCK${count > 1 ? 'S' : ''} BACK` : 'NOTHING TO UNDO');
            if (count) { player.unstick(); audio.play('place', null, 'wood'); }
        };
        this.tnt.onLight = at => audio.play('fuse', at);
        this.tnt.onExplode = (at, power) => {
            audio.play('blast', at);
            gamepad.rumble(1, 400);
            this.explode(at, { radius: power, damage: 12, push: 22, up: 12, self: 55 });
        };
        this.world.onSizzle = (x, y, z) => {
            const at = new THREE.Vector3(x + 0.5, y + 1, z + 0.5);
            audio.play('sizzle', at);
            this.particles.burst(at, 0xDDDDDD);
        };
        input.onFly = () => player.setFlying(!player.flying);
        const nameBlock = () => {
            this.showBlock(toolbar.block);
            audio.play('select');
        };
        toolbar.onTap = i => { toolbar.select(i); nameBlock(); };
        document.getElementById('tool-slot').addEventListener('pointerdown', () => {
            this.inventory.showTab(0);
            if (!this.inventory.open) this.toggleInventory();
        });
        input.onSelect = i => { toolbar.select(i); nameBlock(); };
        input.onScroll = step => { toolbar.scroll(step); nameBlock(); };
        input.onWeapon = step => {
            weapons.step(step);
            audio.play('select');
            hud.showName(weapons.current.label, weapons.current.help);
        };
        input.onPlaying = playing => {
            if (!playing) document.getElementById('speed').innerText = this.quality.report;
            audio.start();
            document.body.classList.toggle('playing', playing);
            if (!playing) this.keepWorld();
            if (playing) {
                this.inventory.hide();
                this.setTitle(false);
                menu.hide();
                menu.message();
            } else if (this.wantInventory) this.inventory.show();
            else menu.show();
            this.wantInventory = false;
        };
        input.onMenuKey = e => !this.inventory.open && menu.key(e);
        input.onRefused = () => { menu.message('CLICK PLAY ONCE MORE'); menu.show(); };
        input.onInventoryKey = e => this.inventory.open && this.inventory.key(e);
        gamepad.isFlying = () => player.flying || player.onLift;
        gamepad.onConnect = () => {
            menu.padConnected();
            hud.toast('CONTROLLER CONNECTED');
        };
        player.onHealth = kind => {
            hud.setHealth(player.health);
            if (kind === 'burn') { this.burning(); return; }
            if (kind !== 'reset') { hud.flash(kind); audio.play(kind); }
            if (kind === 'hurt') gamepad.rumble(0.7, 200);
        };
        player.onFlying = flying => hud.setFlying(flying);
        player.onDeath = () => { this.dead = true; };
        player.onMove = kind => {
            if (kind === 'spring') this.sprung(player.pos);
            if (kind !== 'step' && kind !== 'land') { audio.play(kind); return; }
            const material = this.world.blockUnder(player.pos)?.material;
            if (material) audio.play(kind, null, material);
        };
        powerups.onPickup = kind => {
            hud.toast(kind.message);
            if (!kind.food) audio.play('boost');
        };
        projectiles.onFire = (kind, at) => audio.play({ bubble: 'blow', arrow: 'crossbow', carrot: 'shoot', bomb: 'throw', fireball: 'fire' }[kind], at);
        projectiles.onHitMob = (shot, mob, point) => shot.kind === 'bubble' ? this.catchWithBubble(mob) : this.strike(mob, shot.weapon, shot.velocity.clone().normalize(), point, point.distanceTo(shot.start));
        projectiles.onWater = (shot, point) => {
            if (shot.kind === 'bubble') { this.popAt(point); return; }
            audio.play('sizzle', point);
            this.particles.burst(point, 0xE8F4FF);
        };
        this.birds.onHit = bird => audio.play('squawk', bird.pos);
        this.birds.onFallen = ({ pos }) => {
            this.particles.burst(pos, 0xffffff);
            this.powerups.drop('drumstick', pos.x, pos.y, pos.z, 60);
        };
        mobs.onSpring = at => { this.sprung(at); audio.play('spring', at); };
        this.wagons.onSound = this.elevators.onSound = (name, at) => audio.play(name, at);
        this.wagons.onEnd = w => { if (w.mesh.position.distanceTo(player.pos) < 14) hud.toast('THE TRACK ENDS HERE. PUT A TRACK STOP ON IT'); };
        this.wagons.onThrown = () => hud.toast('END OF THE LINE!');
        this.wagons.onFull = () => hud.toast('NO ROOM TO UNLOAD AT THE STOP');
        this.elevators.onBoard = () => hud.toast(input.touch ? 'HOLD THE ARROWS TO GO UP OR DOWN' : input.padPlaying ? 'HOLD A TO GO UP, B TO GO DOWN' : 'HOLD E TO GO UP, Q TO GO DOWN');
        this.feeding.onBite = at => audio.play('munch', at);
        this.bubbles.onPop = (point, size) => this.popAt(point, size);
        this.bubbles.onCatch = point => audio.play('caught', point);
        mobs.onPopped = bubble => this.bubbles.burst(bubble);
        projectiles.onEnd = (shot, point, block) => {
            if (block && BLOCKS[block.id].blast) this.tnt.light(block.x, block.y, block.z);
            if (shot.kind === 'bomb') {
                audio.play('explode', point);
                this.explode(point, { ...shot.weapon, damage: this.power(shot.weapon), radius: 2.5, self: 15 });
            }
            else if (shot.kind === 'bubble') { if (!shot.caught) this.popAt(point); }
            else if (shot.kind === 'arrow') { if (block) audio.play('thud', point); }
            else this.particles.burst(point, shot.kind === 'fireball' ? 0xFF8A00 : 0xFF8C00);
        };
        this.fireworks.onLaunch = at => audio.play('rocket', at);
        this.fireworks.onBurst = at => audio.play('burst', this.nearer(at, 16));
        mobs.onPet = pet => audio.play(pet.voice, pet.pos);
        mobs.onRoar = dragon => {
            const away = dragon.distanceTo(player.pos);
            if (away > 240) return;
            audio.play('roar', this.nearer(dragon.pos, 6 + away / 9));
            if (!dragon.hunting) hud.toast(`A DRAGON ROARS ${this.whereIs(dragon.pos)}`);
            else if (dragon.stateTime < 1) hud.toast('THE DRAGON HAS SEEN YOU!');
        };
        mobs.onKing = () => {
            hud.toast('THE BUNNY KING IS COMING!');
            audio.play('king', null);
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
        mobs.onVoice = mob => audio.play(mob.voice, mob.pos);
        mobs.onSound = (name, at) => audio.play(name, at);
    }

    // --- Adventure or Build ---
    // Build mode has no creatures, nothing hurts you, and you reach further.
    setMode(build) {
        this.build = build;
        try { localStorage.setItem('pimcraft-mode', build ? 'build' : 'adventure'); } catch { /* not remembered */ }
        this.applyMode();
    }

    switchMode() {
        this.setMode(!this.build);
        this.menu.message(this.build ? 'NO ENEMIES, JUST BUILD' : `ADVENTURE: ${DIFFICULTY[this.difficulty].help}`);
    }

    rememberedMode() {
        try { return localStorage.getItem('pimcraft-mode') === 'build'; } catch { return false; }
    }

    applyMode() {
        this.feeding.clear();
        this.player.safe = this.build;
        this.menu.setMode(this.build);
        this.hud.setMode(this.build);
        this.mobs.clear(true);
        this.powerups.clear();
        this.projectiles.clear();
        if (this.build) this.player.fill();
        this.mobs.populate(this.player, this.build);
        this.updateHud();
    }

    // --- Difficulty: only Adventure notices it. It can change in the middle of a game ---
    setDifficulty(name) {
        this.difficulty = name;
        const level = DIFFICULTY[name];
        try { localStorage.setItem('pimcraft-difficulty', name); } catch { /* not remembered */ }
        this.mobs.level = level;
        this.player.hardness = level.damage;
        this.powerups.plenty = level.food;
        this.menu.setDifficulty(name, level.label);
        this.hud.setDifficulty(level.label);
    }

    nextDifficulty() {
        if (this.build) { this.menu.message('DIFFICULTY IS FOR ADVENTURE'); return; }
        const names = Object.keys(DIFFICULTY);
        this.setDifficulty(names[(names.indexOf(this.difficulty) + 1) % names.length]);
        this.menu.message(DIFFICULTY[this.difficulty].help);
    }

    rememberedDifficulty() {
        try {
            const name = localStorage.getItem('pimcraft-difficulty');
            return Object.keys(DIFFICULTY).includes(name) ? name : 'normal';
        } catch { return 'normal'; }
    }

    // --- Seasons ---
    setSeason(name) {
        this.season = name;
        try { localStorage.setItem('pimcraft-season', name); } catch { /* not remembered */ }
        this.menu.setSeason(name, SEASONS[name].label);
        this.sky.warmth = SEASONS[name].warmth;
        this.weather.setSeason(name);
        this.world.setSeason(name);
    }

    rememberedSeason() {
        try {
            const name = localStorage.getItem('pimcraft-season');
            return SEASON_NAMES.includes(name) ? name : 'summer';
        } catch { return 'summer'; }
    }

    get reach() { return this.build ? BUILD_REACH : REACH; }

    // --- Starting, saving, loading ---
    newWorld() {
        const random = () => Math.floor(Math.random() * 100000);
        this.world.setSeed({ x: random(), z: random() });
        this.world.edits = new Map();
        this.world.noTrees = new Set();
        this.sky.clock = START_OF_DAY;
        this.mobs.clear();
        this.mobs.newDragon();
        this.elevators.clear();
        this.wagons.forget();
        this.restart(null, [], []);
        this.setTitle(true);
        this.keepWorld();
        this.menu.message('A NEW WORLD IS READY', 'good');
    }

    // Starts over in the current world. Everything that was built stays.
    // animals: the ones you placed, which also stay unless told otherwise.
    restart(saved = null, animals = this.mobs.describePlaced(), wagons = this.wagons.describe()) {
        this.dead = false;
        this.elevators.settle();
        this.wagons.clear();
        this.springs.clear();
        this.turntables.clear();
        this.wake();
        this.titleHeight = null;
        this.mobs.clear();
        this.particles.clear();
        this.projectiles.clear();
        this.liquids.clear();
        this.tnt.clear();
        this.hook.release();
        this.fireworks.clear();
        this.bubbles.clear();
        this.feeding.clear();
        this.sparks.clear();
        this.flames.clear();
        this.history.clear();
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
        this.wagons.restore(wagons);
        this.turntables.scan();
        this.mobs.restorePlaced(animals);
        this.mobs.callPets();
        this.applyMode();
        this.sky.update(1, this.player.eye);
        this.world.updateLamps(1, this.player.eye);
    }

    describe() {
        this.elevators.settle();
        while (this.wagons.flying.length) this.wagons.land(this.wagons.flying[0], false);
        return createSave(this.world, this.player, {
            build: this.build, season: this.season, difficulty: this.difficulty,
            dragonSlain: this.mobs.dragonState.slain, animals: this.mobs.describePlaced(), wagons: this.wagons.describe()
        });
    }

    async save() {
        const now = this.builtSoFar();
        if (!await downloadSave(this.describe(), this.input.touch)) return;
        this.saved = now;
        this.menu.message('WORLD SAVED', 'good');
    }

    load(text, message = 'WORLD LOADED') {
        let data;
        try {
            data = readSave(text);
        } catch (err) {
            console.error(err);
            this.menu.message('COULD NOT LOAD THAT FILE', 'error');
            return false;
        }
        this.build = data.build;
        this.elevators.clear();
        this.wagons.forget();
        this.world.setSeed(data.seed, data.generation);
        this.world.edits = data.edits;
        this.world.noTrees = data.noTrees;
        if (data.season) this.setSeason(data.season);
        if (data.difficulty) this.setDifficulty(data.difficulty);
        this.mobs.clear();
        this.mobs.newDragon(data.dragonSlain);
        this.restart(data.player, data.animals, data.wagons);
        this.saved = this.builtSoFar();
        this.menu.message(message, 'good');
        return true;
    }

    // Every quarter of a second in lava.
    burning() {
        this.hud.flash('hurt');
        if (this.time - (this.burnedAt ?? -9) < 0.7) return;
        this.burnedAt = this.time;
        this.hud.toast('LAVA! GET OUT!');
        this.audio.play('hurt');
        this.audio.play('sizzle', this.player.pos);
        this.gamepad.rumble(0.7, 300);
    }

    gameOver() {
        this.audio.play('dead');
        this.restart();
        this.menu.message('GAME OVER - TRY AGAIN?', 'error');
        this.menu.show();
        this.input.stop();
    }

    // Back to the page with all games. A phone keeps the world by itself; on a
    // computer it would be lost, so then you have to press twice.
    exit() {
        this.keepWorld();
        const sure = performance.now() - (this.askedToExit ?? -Infinity) < 8000;
        if (!PHONE && !sure && this.world.edits.size && this.builtSoFar() !== this.saved) {
            this.askedToExit = performance.now();
            this.menu.message('WORLD NOT SAVED! PRESS EXIT AGAIN TO LEAVE', 'error');
            return;
        }
        location.href = GAME_SELECTOR;
    }

    builtSoFar() { return JSON.stringify(this.describe().mods); }

    // A page of its own in a window next to the game, which waits meanwhile.
    openGuide() {
        if (this.input.enabled) this.input.stop();
        const size = this.input.touch ? '' : `popup,width=${Math.min(1100, screen.availWidth - 80)},height=${Math.min(860, screen.availHeight - 80)}`;
        const page = window.open('help.html', 'pimcraft-guide', size);
        if (page) page.focus(); else this.menu.message('USE MOUSE OR KEYBOARD, AND ALLOW POP-UPS', 'error');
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

    // Loud things are heard from further away than the rest.
    nearer(at, distance) {
        const { eye } = this.player, way = new THREE.Vector3().copy(at).sub(eye);
        return eye.add(way.clampLength(0, distance));
    }

    whereIs(at) {
        const look = this.player.lookDirection, { pos } = this.player;
        const turn = Math.atan2(at.x - pos.x, at.z - pos.z) - Math.atan2(look.x, look.z);
        const side = Math.sin(turn), ahead = Math.cos(turn);
        return Math.abs(side) > Math.abs(ahead) ? (side > 0 ? 'TO YOUR LEFT' : 'TO YOUR RIGHT') : ahead > 0 ? 'AHEAD OF YOU' : 'BEHIND YOU';
    }

    // --- Weapons ---
    use() { this.history.record('use', () => this.useTool()); }

    useTool() {
        const weapon = this.weapons.current;
        this.useCooldown = weapon.cooldown;
        this.weapons.swing();
        if (weapon.kind === 'melee' || weapon.kind === 'smash') this.audio.play('swing');

        const eye = this.player.eye;
        const look = this.player.lookDirection;
        if (weapon.shot === 'bubble' && this.player.underwater) {
            this.popAt(eye.addScaledVector(look, 0.9));
            this.hud.toast('BUBBLES BURST UNDER WATER');
            return;
        }
        if (weapon.kind === 'shoot' || weapon.kind === 'throw') {
            const kind = weapon.shot || 'bomb';
            const aim = look.clone();
            if (kind === 'bomb') aim.y += 0.25;
            const from = eye.addScaledVector(look, 0.4);
            from.y -= 0.1;
            this.projectiles.fire(kind, from, aim, weapon.speed, { owner: 'player', weapon });
            return;
        }

        // A creature can only be hit when no block is in the way.
        const block = this.world.raycast(eye, look, this.reach);
        const fights = weapon.kind !== 'tool' || FIGHTS.includes(weapon.mines);
        const wagon = fights && this.wagons.raycast(eye, look, Math.min(this.reach, block ? block.distance : Infinity));
        if (wagon && wagon.wagon.cargo.length) {
            // The top block first. It comes to your hand, so you can put it down again.
            const block = BLOCKS[this.wagons.unload(wagon.wagon)];
            this.toolbar.take(block.item);
            this.hud.showName(block.label, `${wagon.wagon.cargo.length} LEFT IN THE WAGON`);
            this.audio.play('place', wagon.point, block.material || 'stone');
            return;
        }
        if (wagon) {
            this.wagons.remove(wagon.wagon);
            this.particles.burst(wagon.point, 0x8D96A3);
            this.audio.play('mine', wagon.point, 'metal');
            return;
        }
        const target = fights ? this.mobs.raycast(eye, look, Math.min(weapon.reach, block ? block.distance : Infinity), weapon.kind !== 'tool') : null;
        if (weapon.kind === 'smash') {
            const distance = target ? target.distance : Math.min(block ? block.distance : Infinity, 3);
            const point = eye.addScaledVector(look, distance);
            this.particles.burst(point, 0xF2B90F);
            this.audio.play('smash', point);
            this.mobs.hurtAround(point, weapon.radius, this.power(weapon), weapon.push, weapon.up);
        } else if (target) {
            this.strike(target.mob, weapon, look, target.point);
        } else if (weapon.kind === 'tool') {
            if (weapon.mines === 'liquid') this.useBucket(eye, look, block);
            else if (weapon.mines === 'rocket') this.fireworks.launch(eye.addScaledVector(look, 0.8), look);
            else if (weapon.mines === 'light') this.igniteFar(eye, look);
            else if (weapon.mines === 'fish') this.angle(eye, look);
            else if (weapon.mines === 'hook') { if (this.hook.shoot(eye, look)) this.audio.play('hook'); }
            else if (!block) return;
            else if (weapon.mines === 'wand') this.extend(block);
            else if (weapon.mines === 'paint') this.paint(block);
            else this.mine(block, weapon.mines);
        }
    }

    power(weapon) { return weapon.damage * (this.player.boosts.power > 0 ? 2 : 1); }

    // Returns true when it was caught, so the little bubble became a big one.
    catchWithBubble(mob) {
        const why = this.bubbles.capture(mob);
        if (why) this.hud.toast(why);
        return why === null;
    }

    popAt(point, size = 0.25) {
        this.audio.play('pop', point);
        for (let i = 0, n = size > 0.3 ? 40 : 14; i < n; i++) {
            const a = Math.random() * Math.PI * 2, y = Math.random() * 2 - 1, r = Math.sqrt(1 - y * y);
            const x = Math.cos(a) * r, z = Math.sin(a) * r, speed = 0.8 + Math.random() * 1.4;
            this.sparks.add(point.x + x * size, point.y + y * size, point.z + z * size, x * speed, y * speed, z * speed,
                [[0.5, 0.8, 1], [1, 0.65, 0.9], [0.8, 1, 0.85]][i % 3], 0.3 + Math.random() * 0.3, { size: 0.07, gravity: 4, drag: 1.5 });
        }
    }

    // distance: how far an arrow or carrot has flown.
    strike(mob, weapon, direction, point, distance = 0) {
        if (mob.bubble) { this.bubbles.burst(mob.bubble); return; }
        if (mob.armored && !weapon.pierces) {
            this.audio.play('clang', point);
            this.hud.toast('ONLY ARROWS HURT THE DRAGON');
            return;
        }
        this.particles.burst(point, mob.particleColor);
        this.audio.play('hit', point);
        let damage = this.power(weapon);
        if (mob.arrowDamage) {
            damage *= mob.arrowDamage(distance) / weapon.damage;
            if (distance < 20) this.hud.toast('CLOSE HIT!');
        }
        this.mobs.hurt(mob, damage, direction, weapon.push, weapon.up, weapon.pierces);
    }

    igniteFar(eye, look) {
        const hit = this.world.raycast(eye, look, LIGHTER_REACH);
        if (!hit || !this.tnt.light(hit.x, hit.y, hit.z)) this.hud.toast('AIM AT TNT');
    }

    // Clears a ball of blocks, lights other TNT, hurts creatures, and you if you stand close.
    // blast: { radius, damage, push, up, self }
    explode(point, blast) {
        const { radius } = blast;
        for (const color of [0xFFF3B0, 0xFF8A00, 0xFFFFFF, 0xD22B2B]) {
            for (let i = 0; i < Math.min(4, radius / 2); i++) {
                const spread = () => (Math.random() - 0.5) * radius;
                this.particles.burst(new THREE.Vector3(point.x + spread(), point.y + spread(), point.z + spread()), color);
            }
        }
        this.history.record('blast', () => this.clearBall(point, radius));
        this.mobs.hurtAround(point, radius + 1.5, blast.damage, blast.push, blast.up);
        const body = this.player.eye;
        body.y -= 0.8;
        const away = body.distanceTo(point);
        const reach = radius + 0.5 + (radius > 3 ? 1.5 : 0);
        if (away < reach) this.player.damage(Math.round(blast.self * (radius > 3 ? 1.15 - away / reach : 1)), point);
    }

    clearBall(point, radius) {
        const cx = Math.floor(point.x), cy = Math.floor(point.y), cz = Math.floor(point.z), r = Math.ceil(radius);
        for (let x = cx - r; x <= cx + r; x++) {
            for (let y = cy - r; y <= cy + r; y++) {
                for (let z = cz - r; z <= cz + r; z++) {
                    // A rough edge looks more like a crater than a clean ball.
                    const edge = radius > 3 ? Math.random() * 0.9 : 0;
                    if (Math.hypot(x + 0.5 - point.x, y + 0.5 - point.y, z + 0.5 - point.z) > radius - edge) continue;
                    const id = this.world.get(x, y, z);
                    if (id === AIR || BLOCKS[id].liquid || BLOCKS[id].name === 'obsidian') continue;
                    if (BLOCKS[id].blast) this.tnt.light(x, y, z, 0.15 + Math.random() * 0.5);
                    else this.dig(x, y, z);
                }
            }
        }
    }

    killed(mob) {
        const { x, y, z } = mob.pos;
        this.particles.burst(new THREE.Vector3(x, y + mob.height / 2, z), mob.particleColor);
        this.audio.play(mob === this.lastBoss ? 'victory' : 'kill', mob.pos);
        mob.onDeath(this.player);
        if (mob === this.lastDragon) this.dragonDown(mob);
        else if (mob === this.lastBoss) {
            this.hud.toast('YOU BEAT THE BUNNY KING!');
            ['heart', 'heart', 'shield', 'power'].forEach((name, i) => {
                const angle = i / 4 * Math.PI * 2;
                this.powerups.drop(name, x + Math.cos(angle) * 1.5, y + 0.5, z + Math.sin(angle) * 1.5, 60);
            });
        } else if (mob.food && !mob.inLava) {        // nothing is left of it in lava
            this.powerups.drop(mob.food, x, y + 0.5, z, 60, mob.voice === 'fish');
        } else if (mob.pet) {
            this.hud.toast(`YOUR ${mob.voice.toUpperCase()} IS GONE`);
        } else if (!mob.friendly && !mob.inLava && Math.random() < POWERUPS.dropChance) {
            this.powerups.drop(this.powerups.randomName(this.player.health), x, y + 0.5, z, 30);
        }
    }

    dragonDown(dragon) {
        const { x, y, z } = dragon.pos;
        this.hud.toast('YOU DEFEATED THE DRAGON!');
        for (let i = 0; i < 5; i++) this.fireworks.burst(new THREE.Vector3(x + (i - 2) * 3, y + (i % 2) * 3, z));
        for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2;
            this.fireworks.launch(this.player.pos.clone().add(new THREE.Vector3(Math.cos(a) * 9, 2, Math.sin(a) * 9)), new THREE.Vector3(0, 1, 0), 0.8 + i * 0.12);
        }
        ['heart', 'heart', 'heart', 'shield', 'power', 'speed'].forEach((name, i) => {
            const a = i / 6 * Math.PI * 2;
            this.powerups.drop(name, x + Math.cos(a) * 2, y + 0.5, z + Math.sin(a) * 2, 90, true);
        });
        this.keepWorld();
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
        if (block.material) this.audio.play('mine', point, block.material);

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
        for (let dx = -3; dx <= 3; dx++) {
            for (let dz = -3; dz <= 3; dz++) {
                for (let ly = Math.max(bottom, top - 9); ly <= top + 3; ly++) {
                    if (BLOCKS[world.get(x + dx, ly, z + dz)]?.leafy) leaves.push([x + dx, ly, z + dz]);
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

    // The blocks around this one that are the same and lie in the same surface.
    surface({ x, y, z, id, normal }, size) {
        const flat = [0, 1, 2].filter(i => normal[i] === 0);
        const found = [], seen = new Set(), queue = [[0, 0]];
        while (queue.length) {
            const [a, b] = queue.shift();
            const key = `${a},${b}`;
            if (seen.has(key) || Math.max(Math.abs(a), Math.abs(b)) > size) continue;
            seen.add(key);
            const cell = [x, y, z];
            cell[flat[0]] += a;
            cell[flat[1]] += b;
            if (this.world.get(...cell) !== id) continue;
            found.push(cell);
            queue.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
        }
        return found;
    }

    // The wand puts a new layer of the same block on top of a surface, up to 5 by 5.
    extend(hit) {
        const block = BLOCKS[hit.id];
        if (block.kind === 'door' || block.furniture || block.support) { this.hud.toast('THE WAND NEEDS A PLAIN BLOCK'); return; }
        const cells = this.surface(hit, 2)
            .map(([x, y, z]) => ({ x: x + hit.normal[0], y: y + hit.normal[1], z: z + hit.normal[2], id: hit.id }))
            .filter(c => {
                const there = this.world.get(c.x, c.y, c.z);
                return (there === AIR || BLOCKS[there].liquid) && !this.inTheWay(c);
            });
        if (cells.length) this.change(cells, 'magic');
    }

    // The roller turns up to 3 by 3 blocks into the one you hold.
    paint(hit) {
        const to = this.toolbar.block, from = BLOCKS[hit.id];
        if (to.boxes || to.liquid || to.animal || to.food || from.boxes) { this.hud.toast('THE ROLLER ONLY WORKS WITH WHOLE BLOCKS'); return; }
        if (to.id === from.id) return;
        for (const [x, y, z] of this.surface(hit, 1)) this.world.set(x, y, z, to.id);
        this.particles.burst(hit.point, to.color);
        this.audio.play('magic', hit.point);
    }

    // The fishing rod catches the fish nearest to where the hook lands.
    angle(eye, look) {
        const hit = this.world.raycast(eye, look, 20, true);
        if (!hit || BLOCKS[hit.id].liquid !== 'water') { this.hud.toast('POINT AT WATER'); return; }
        this.audio.play('splash', hit.point);
        this.particles.burst(hit.point, 0xCFE6FF);
        const near = this.mobs.list.filter(m => m.voice === 'fish' && m.distanceTo(hit.point) < 4.5)
            .sort((a, b) => a.distanceTo(hit.point) - b.distanceTo(hit.point))[0];
        if (near) this.mobs.hurt(near, 99); else this.hud.toast('NO FISH THERE. TRY CLOSER TO ONE');
    }

    // An empty bucket takes a source of water or lava; a full one pours it out.
    // Each needs its own click, or holding the button would do both in turn.
    useBucket(eye, look, block) {
        if (this.bucketHeld) return;
        this.bucketHeld = true;
        const near = block ? Math.min(this.reach, block.distance) : this.reach;
        const hit = this.world.raycast(eye, look, near, true);
        const liquid = hit && BLOCKS[hit.id].liquid;
        if (liquid && (!this.bucket || this.bucket === liquid)) {
            const source = this.liquids.sourceOf(liquid, hit.x, hit.y, hit.z);
            if (!source) { this.hud.toast('THIS COMES FROM A SPRING'); return; }
            this.liquids.calm = 2.5;
            this.world.set(...source, AIR);
            this.particles.burst(hit.point, BLOCKS[hit.id].color);
            this.setBucket(liquid);
        } else if (this.bucket && hit) {
            const at = [hit.x + hit.normal[0], hit.y + hit.normal[1], hit.z + hit.normal[2]];
            const there = BLOCKS[this.world.get(...at)];
            if (there && !there.liquid && !there.support) return;
            this.pour(this.bucket, ...at);
            this.setBucket(null);
        } else {
            this.hud.toast(this.bucket ? 'POINT AT THE GROUND TO POUR' : 'POINT AT WATER OR LAVA');
            return;
        }
        this.audio.play('splash', hit.point);
    }

    setBucket(liquid) {
        this.bucket = liquid;
        this.weapons.fillBucket(liquid ? { water: 0x2F7FE0, lava: 0xFF6A00 }[liquid] : 0x3E434C);
        this.hud.showName(liquid ? `Bucket of ${liquid}` : 'Empty bucket');
    }

    // Puts down a source; in a hole it goes on until the hole is full.
    pour(liquid, x, y, z) {
        this.world.set(x, y, z, ID[liquid]);
        this.liquids.poured(liquid, x, y, z, this.history.follow());
    }

    place() { this.history.record('place', () => this.placeBlock()); }

    placeBlock() {
        this.placeCooldown = ACTION_DELAY;
        if (this.useWagon()) return;
        const { animal, food } = this.toolbar.block;
        if (food && this.feed(food)) return;
        const thing = this.world.raycast(this.player.eye, this.player.lookDirection, this.reach);
        // Shift: build against it instead.
        const usable = thing && BLOCKS[thing.id].use && !(BLOCKS[thing.id].use === 'spin' && thing.normal[1]);   // on top you build
        if (usable && !this.input.sprint) { this.useFurniture(thing); return; }
        const hit = this.world.raycast(this.player.eye, this.player.lookDirection, this.reach, IN_WATER.includes(animal));
        if (!hit) return;
        if (animal) { this.placeAnimal(animal, hit); return; }
        if (BLOCKS[hit.id].kind === 'door' || BLOCKS[hit.id].kind === 'gate') {
            this.placeCooldown = 0.4;
            this.change(toggled(hit), 'door');
            return;
        }
        if (BLOCKS[hit.id].blast && !BLOCKS[this.toolbar.block.id].blast) {
            this.placeCooldown = 0.4;
            this.tnt.light(hit.x, hit.y, hit.z);
            return;
        }
        const { spinner } = hit;
        const wanted = plan(this.world, this.toolbar.block, hit, this.player.yawObject.rotation.y - (spinner ? spinner.angle : 0));
        if (typeof wanted === 'string') { this.hud.toast(wanted); return; }
        if (spinner && !wanted.every(c => spinner.holds(c.x, c.y, c.z))) { this.hud.toast('THAT IS OVER THE EDGE OF THE TURNTABLE'); return; }
        this.change(wanted, this.toolbar.block.liquid ? 'splash' : 'place');
    }

    // To an animal you point at, or else down on the ground or the water.
    // Returns false when there is a door or gate to open instead.
    feed(food) {
        const { eye, lookDirection: look } = this.player;
        const block = this.world.raycast(eye, look, this.reach);
        const target = this.mobs.raycast(eye, look, block ? block.distance : this.reach);
        this.placeCooldown = 0.4;
        if (target && this.mobs.nameOf(target.mob)) {
            const answer = this.feeding.give(target.mob, food);
            if (answer) this.hud.toast(answer);
            return true;
        }
        if (block && (BLOCKS[block.id].use || ['door', 'gate'].includes(BLOCKS[block.id].kind))) return false;
        const hit = this.world.raycast(eye, look, this.reach, true);
        if (!hit) return true;
        const { point: p, normal: n } = hit;
        this.feeding.put(food, p.x + n[0] * 0.25, p.y + (n[1] < 0 ? -0.3 : 0.02), p.z + n[2] * 0.25);
        this.audio.play(BLOCKS[hit.id].liquid ? 'splash' : 'place', p, BLOCKS[hit.id].liquid ? null : 'leaf', 0.5);
        return true;
    }

    showBlock(block) { this.hud.showName(block.label, block.food ? eatersOf(block.food) : block.help); }

    // Right click on a wagon to ride it, or put a new one on rails.
    useWagon() {
        const { player } = this, { eye, lookDirection: look } = player;
        const block = this.world.raycast(eye, look, this.reach);
        const hit = this.wagons.raycast(eye, look, Math.min(this.reach, block ? block.distance : Infinity));
        if (hit && !this.input.sprint) {
            this.placeCooldown = 0.4;
            const { block: held } = this.toolbar;
            if (held.animal) { this.boardAnimal(hit.wagon, held.animal); return true; }
            if (hit.wagon.animal) { this.hud.toast('THE WAGON IS TAKEN'); return true; }
            if (this.wagons.canCarry(held) && player.seat?.ride !== hit.wagon) {
                const count = this.wagons.load(hit.wagon, held);
                this.hud.toast(count ? `LOADED ${count} OF 4${count === 1 ? '. TO RIDE, HOLD RAILS OR A WAGON' : ''}` : 'THIS WAGON IS FULL');
                if (count) this.audio.play('place', hit.point, held.material || 'stone');
                return true;
            }
            if (hit.wagon.cargo.length) { this.hud.toast('HIT IT WITH A TOOL TO UNLOAD IT FIRST'); return true; }
            this.wagons.ride(hit.wagon);
            this.hud.toast(this.input.touch || this.input.padPlaying ? 'JUMP TO GET OUT' : 'PRESS R TO GET OUT');
            return true;
        }
        if (!this.toolbar.block.machine?.wagon) return false;
        this.placeCooldown = 0.4;
        const on = block && BLOCKS[block.id];
        if (on && on.use) return false;
        const why = on && (on.kind === 'rail' || on.kind === 'stop') ? this.wagons.add(block.x, block.y, block.z, facing(player.yawObject.rotation.y)) : 'PUT IT ON RAILS';
        if (why) this.hud.toast(why);
        return true;
    }

    boardAnimal(wagon, name) {
        if (!this.build) { this.hud.toast('ANIMALS CAN BE PLACED IN BUILD MODE'); return; }
        if (IN_WATER.includes(name)) { this.hud.toast('THIS ONE STAYS IN THE WATER'); return; }
        if (wagon.animal || wagon.cargo.length) { this.hud.toast('THE WAGON IS TAKEN'); return; }
        if (this.mobs.placed.length >= MOBS.maxPlaced) { this.hud.toast(`${MOBS.maxPlaced} ANIMALS IS THE MOST`); return; }
        const { x, y, z } = wagon.mesh.position, mob = this.mobs.place(name, x, y + 0.4, z);
        if (mob) this.wagons.board(wagon, mob); else this.hud.toast('NO ROOM HERE');
    }

    sprung({ x, y, z }) {
        const cell = [Math.floor(x), Math.floor(y - 0.05), Math.floor(z)], what = BLOCKS[this.world.get(...cell)]?.machine;
        if (what?.launch) this.springs.pop(cell[0] + 0.5, cell[1], cell[2] + 0.5, what.color);
    }

    // Slow, fast, off.
    spin(hit) {
        const middle = middleOf(this.world, hit.x, hit.y, hit.z);
        if (!middle) return;
        const now = SPINS.findIndex(s => s[1] === middle.speed), next = SPINS[(now + 1) % SPINS.length];
        this.world.set(middle.x, middle.y, middle.z, ID[middle.table + next[0]]);
        this.hud.toast(`TURNTABLE: ${{ '': 'SLOW', _fast: 'FAST', _off: 'OFF' }[next[0]]}`);
        this.audio.play('switch', hit.point);
    }

    // The button is on the wall of the floor you stand on.
    callElevator({ x, y, z }) {
        let floor = y;
        while (floor > y - 4 && !this.world.isSolid(x, floor - 1, z)) floor--;
        // A shaft in front of it has no floor: then the height of your own feet counts.
        if (floor <= y - 4) floor = Math.floor(this.player.pos.y + 0.1);
        this.hud.toast(this.elevators.call(x, floor, z) ? 'THE ELEVATOR IS COMING' : 'THERE IS NO ELEVATOR NEAR THIS BUTTON');
    }

    // Right click on a chair, bed, lamp and so on.
    useFurniture(hit) {
        const { x, y, z, id, point } = hit, block = BLOCKS[id], { player, audio, hud } = this;
        const at = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);
        this.placeCooldown = 0.4;
        if (hit.spinner) hit.spinner.turn(at, 1);
        if (block.use === 'switch') {
            for (const cell of switched(hit)) this.world.set(cell.x, cell.y, cell.z, cell.id);
            audio.play('switch', at);
        } else if (block.use === 'sit') {
            if (player.flying) { hud.toast('LAND FIRST, THEN SIT DOWN'); return; }
            const front = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];      // the way each chair faces
            const turned = hit.spinner ? hit.spinner.angle : 0;
            player.sit(at.x, y + block.seat, at.z, block.furniture.turns === false ? player.yawObject.rotation.y : front[block.dir] + turned);
            audio.play('place', at, 'grass', 0.6);
            hud.toast('MOVE TO STAND UP');
        } else if (block.use === 'sleep') this.sleep();
        else if (block.use === 'spin') this.spin(hit);
        else if (block.use === 'call') { audio.play('switch', at); this.callElevator(hit); }
        else if (block.use === 'water') {
            audio.play('splash', at, null, 0.5);
            this.particles.burst(point, 0x9CCBFF);
        } else if (block.use === 'flush') audio.play('flush', at);
        else if (block.use === 'piano') {
            this.placeCooldown = 0.16;
            audio.play('piano', at);
        } else if (block.use === 'radio') {
            if (!audio.music) audio.toggleMusic(); else audio.nextTrack();
            hud.toast(`MUSIC: ${audio.trackLabel.toUpperCase()}`);
        } else if (block.use === 'clock') {
            // Sunrise is at 6, sunset at 20 past 8 in the evening.
            const minutes = Math.floor((this.sky.clock * 24 + 6) % 24 * 60);
            hud.toast(`IT IS ${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
        }
    }

    // A bed takes you to the next morning.
    sleep() {
        if (this.asleep) return;
        const { player, sky, hud, mobs } = this;
        if (sky.night < 0.35) { hud.toast('YOU CAN SLEEP WHEN IT GETS DARK'); return; }
        if (mobs.list.some(m => !m.friendly && !m.bubble && m.distanceTo(player.pos) < 10)) { hud.toast('NOT NOW: ENEMIES ARE NEAR'); return; }
        this.asleep = 1.6;
        document.body.classList.add('asleep');
    }

    // The screen goes dark, the night passes, and it is light again.
    dream(dt) {
        if (!this.asleep) return;
        const before = this.asleep;
        this.asleep = Math.max(0, before - dt);
        if (before > 0.6 && this.asleep <= 0.6) {
            this.sky.clock = MORNING;
            if (this.player.health < PLAYER.maxHealth) this.player.fill();
            document.body.classList.remove('asleep');
            this.hud.toast('GOOD MORNING!');
        }
    }

    wake() {
        this.asleep = 0;
        document.body.classList.remove('asleep');
    }

    placeAnimal(name, hit) {
        this.placeCooldown = 0.4;
        if (!this.build) { this.hud.toast('ANIMALS CAN BE PLACED IN BUILD MODE'); return; }
        if (this.mobs.placed.length >= MOBS.maxPlaced) { this.hud.toast(`${MOBS.maxPlaced} ANIMALS IS THE MOST`); return; }
        const inside = IN_WATER.includes(name) && BLOCKS[hit.id].liquid === 'water';
        const [nx, ny, nz] = inside ? [0, 0, 0] : hit.normal;
        const mob = this.mobs.place(name, hit.x + nx + 0.5, hit.y + ny + (inside ? 0.05 : 0.01), hit.z + nz + 0.5);
        if (!mob) { this.hud.toast(name === 'fish' ? 'FISH NEED WATER' : 'NO ROOM HERE'); return; }
        this.audio.play(mob.voice, mob.pos);
    }

    inTheWay({ x, y, z, id }) {
        const { player, mobs } = this;
        // On a turntable the place where you stand is turned back, like the blocks.
        const where = body => { const t = this.world.spinnerAt(body.pos); return t && t.holds(x, y, z) ? t.turn(body.pos.clone(), -1) : body.pos; };
        return bodyInBlock(BLOCKS[id], x, y, z, where(player), PLAYER.radius, PLAYER.height)
            || mobs.list.some(m => !m.pet && !m.roams && bodyInBlock(BLOCKS[id], x, y, z, where(m), m.half, m.height));
    }

    // Puts blocks in the world, unless somebody is standing there.
    change(cells, sound) {
        if (cells.some(c => this.inTheWay(c))) return;
        for (const { x, y, z, id } of cells) {
            if (BLOCKS[id].liquid) this.pour(BLOCKS[id].liquid, x, y, z); else this.world.set(x, y, z, id);
        }
        const { x, y, z } = cells[0];
        const { material } = BLOCKS[cells[0].id];
        this.audio.play(sound, new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), sound === 'place' ? material || 'stone' : null);
    }

    // --- Loop ---
    frame() {
        requestAnimationFrame(() => this.frame());
        const now = performance.now();
        const real = (now - this.lastFrame) / 1000;
        // Fast phone screens ask for 120 frames a second. Half of that is smooth,
        // and keeps the phone cool enough to hold on to it.
        if (PHONE && real < 0.01) return;
        this.lastFrame = now;
        this.hud.frame(real);
        if (this.input.enabled) this.quality.frame(real);
        this.gamepad.update(Math.min(real, 0.1));
        if (this.input.enabled) this.update(Math.min(real, 0.1));
        this.world.update(this.player.pos.x, this.player.pos.z, CHUNK_BUDGET_MS);
        // Shadows are the most work of all, and 30 times a second looks just as good.
        this.shadowAge += real;
        if (this.shadowAge > 1 / SHADOWS_PER_SECOND - 0.004 && this.quality.shadows) {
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
        const sin = Math.sin(angle), cos = Math.cos(angle);
        // Stay above the trees, here and on the way to the middle.
        let wanted = Math.max(y, this.world.terrain.surface(Math.floor(x), Math.floor(z))) + 13;
        for (const d of [24, 20, 16, 12]) {
            for (const side of [-3, 0, 3]) {
                wanted = Math.max(wanted, this.world.topOf(Math.floor(x + sin * d + cos * side), Math.floor(z + cos * d - sin * side)) + 4);
            }
        }
        if (this.titleHeight === null) this.titleHeight = wanted;
        this.titleHeight += (wanted - this.titleHeight) * Math.min(1, dt * 0.8);
        const height = this.titleHeight;
        this.titleCamera.position.set(x + sin * 20, height + Math.sin(angle * 2.3) * 1.2, z + cos * 20);
        this.titleCamera.lookAt(x, height - 9, z);
        this.sky.update(dt, this.titleCamera.position);
        this.scenery(dt, this.titleCamera.position);
    }

    update(dt) {
        this.time += dt;
        this.useCooldown -= dt;
        this.dream(dt);
        this.placeCooldown -= dt;
        const { input, player } = this;
        const using = input.takeUse();
        if (!using) this.bucketHeld = false;
        if (using && this.useCooldown <= 0) this.use();
        if (input.takePlace() && this.placeCooldown <= 0) this.place();

        this.hook.update(dt, input);
        player.update(dt, input);
        this.liquids.update(dt);
        animateLiquids(this.time);
        this.world.update(player.pos.x, player.pos.z, CHUNK_BUDGET_MS);
        if (!this.dead) this.mobs.update(dt, player, this.time, this.build);
        this.turntables.update(dt);
        this.elevators.update(dt, input);
        document.body.classList.toggle('lifting', player.onLift);
        this.wagons.update(dt);
        this.springs.update(dt);
        if (!this.dead) this.projectiles.update(dt, this.mobs, player);
        if (!this.dead) this.tnt.update(dt);
        if (this.dead) return this.gameOver();

        this.powerups.update(dt, player, !this.build);
        this.particles.update(dt);
        this.fireworks.update(dt);
        this.bubbles.update(dt);
        this.feeding.update(dt);
        this.sparks.update(dt);
        this.flames.update(dt);
        const speed = player.onGround ? Math.hypot(player.velocity.x, player.velocity.z) : 0;
        this.weapons.update(dt, using, speed);
        const eye = player.eye;
        const aimed = this.world.raycast(eye, player.lookDirection, this.reach);
        this.outline.visible = aimed !== null;
        if (aimed) this.frameBlock(aimed);
        this.sky.update(dt, eye);
        this.world.setAbove(this.sky.darkness < 0.02);
        this.world.updateLamps(dt, eye, 0.45 + 0.55 * Math.max(this.sky.night, this.sky.darkness));
        this.scenery(dt, eye);
        this.audio.update(eye, player.yawObject.rotation.y, this.sky.darkness, this.sky.liquid !== null);
        this.listen(dt, eye);
        this.updateHud();
    }

    // Finds out now and then which sounds of nature belong here.
    listen(dt, eye) {
        this.listenTimer = (this.listenTimer || 0) - dt;
        if (this.listenTimer <= 0) {
            this.listenTimer = 1;
            const find = kind => {
                for (let r = 2; r <= 14; r += 3) {
                    for (let i = 0; i < 8; i++) {
                        const a = (i + r) * 0.785, x = Math.floor(eye.x + Math.cos(a) * r), z = Math.floor(eye.z + Math.sin(a) * r);
                        for (const y of [Math.floor(eye.y) - 2, Math.floor(eye.y) - 4, Math.floor(eye.y)]) {
                            if (BLOCKS[this.world.get(x, y, z)]?.liquid === kind) return { x, y, z };
                        }
                    }
                }
                return null;
            };
            const land = this.world.terrain.biome?.(Math.floor(eye.x), Math.floor(eye.z));
            this.around = { water: find('water'), lava: find('lava'), birds: !['desert', 'mesa', 'tundra'].includes(land) };
        }
        this.audio.ambience(dt, { ...this.around, night: this.sky.night, dark: this.sky.darkness });
    }

    // Birds and falling snow or leaves, in the game and behind the title.
    scenery(dt, eye) {
        const under = this.sky.darkness > 0.5 || !!this.sky.liquid;
        this.birds.update(dt, eye, this.sky.night, under);
        this.weather.update(dt, eye, under, 1 - this.sky.night);
    }

    // Fits the frame around the whole block, or around a door or torch.
    frameBlock({ x, y, z, id, spinner }) {
        const boxes = aimOf(BLOCKS[id], this.world.getter, x, y, z) || [[0, 0, 0, 1, 1, 1]];
        const low = [0, 1, 2].map(i => Math.min(...boxes.map(b => b[i])));
        const high = [3, 4, 5].map(i => Math.max(...boxes.map(b => b[i])));
        this.outline.position.set(x + (low[0] + high[0]) / 2, y + (low[1] + high[1]) / 2, z + (low[2] + high[2]) / 2);
        this.outline.rotation.y = spinner ? spinner.angle : 0;
        if (spinner) spinner.turn(this.outline.position, 1);
        this.outline.scale.set(high[0] - low[0], high[1] - low[1], high[2] - low[2]);
    }

    updateHud() {
        const { king, dragon } = this.mobs;
        this.lastBoss = king;
        this.lastDragon = dragon;
        const boss = dragon && dragon.hunting ? dragon : king;
        this.hud.setBunnies(this.mobs.bunnyCount, this.mobs.untilKing);
        const { terrain } = this.world, p = this.player.pos;
        this.hud.setLand(terrain.biome ? BIOMES[terrain.biome(Math.floor(p.x), Math.floor(p.z))].label : 'Green hills');
        this.hud.setBoosts(this.player.boosts);
        this.hud.setBoss(boss, boss && boss === dragon ? 'DRAGON' : 'BUNNY KING');
    }

    resize() {
        for (const camera of [this.camera, this.titleCamera]) {
            const wide = innerWidth / innerHeight;
            camera.aspect = wide;
            // Upright on a phone: look higher and lower, or you would only see a narrow strip.
            if (camera === this.camera) camera.fov = Math.max(VIEW, Math.min(95, 2 * Math.atan(Math.tan(Math.PI / 6) / wide) * 180 / Math.PI));
            camera.updateProjectionMatrix();
        }
        this.renderer.setSize(innerWidth, innerHeight);
    }
}

// Reachable from the browser console, handy when debugging.
window.pimcraft = new Game();
