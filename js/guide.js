// The guide: a page of its own, made from the same lists and models as the game,
// so the pictures are always right.
import { MOBS } from './config.js';
import { PLACEABLE, TABS } from './world/blocks.js';
import { createBlockTextures } from './world/textures.js';
import { eatersOf, menuFor } from './world/food.js';
import { WEAPONS } from './weapons.js';
import { POWERUP_KINDS } from './powerups.js';
import { drawIcon, drawToolIcon } from './ui/icons.js';
import { ANIMALS as KINDS } from './entities/spawner.js';
import { Bunny } from './entities/bunny.js';
import { HotDog } from './entities/hotdog.js';
import { MustardSlime } from './entities/slime.js';
import { EvilFrog } from './entities/evilfrog.js';
import { ChiliSpitter } from './entities/chili.js';
import { ShadowBunny } from './entities/shadowbunny.js';
import { StoneGolem } from './entities/golem.js';
import { BunnyKing } from './entities/bunnyking.js';
import { Dragon } from './entities/dragon.js';
import { ANIMALS, BIRD, ENEMIES, ENERGY, MODES, NOT_FOOD, PHONE_WORDS, POWERS, START, TAB_HELP, TOOLS, textFor } from './guidetext.js';

const $ = id => document.getElementById(id);
const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
};

// --- Pictures of creatures: the real models, photographed once ---
const SHOT = 160;
class Photographer {
    constructor() {
        this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
        this.renderer.setSize(SHOT, SHOT, false);
        this.scene = new THREE.Scene();
        this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f72, 0.75));
        const sun = new THREE.DirectionalLight(0xfff2d6, 0.65);
        sun.position.set(2, 4, 5);
        this.scene.add(sun);
        this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 400);
    }

    // turn: how far it is turned away from you.
    shoot(object, turn = 0.55, zoom = 1) {
        object.position.set(0, 0, 0);
        object.rotation.y = turn;
        this.scene.add(object);
        object.updateMatrixWorld(true);
        const box = new THREE.Box3();
        object.traverse(o => { if (o.isMesh && o.visible) box.expandByObject(o); });
        const middle = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
        const far = size * 0.5 / Math.tan(this.camera.fov * Math.PI / 360) * 1.02 / zoom;
        this.camera.position.copy(middle).add(new THREE.Vector3(0, 0.28, 1).normalize().multiplyScalar(far));
        this.camera.lookAt(middle);
        this.renderer.render(this.scene, this.camera);
        this.scene.remove(object);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SHOT;
        canvas.getContext('2d').drawImage(this.renderer.domElement, 0, 0);
        return canvas;
    }

    boxes(parts) {
        const group = new THREE.Group();
        for (const [color, w, h, d, x, y, z, roll = 0] of parts) {
            const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
            box.position.set(x, y, z);
            box.rotation.z = roll;
            group.add(box);
        }
        return group;
    }
}

let photographer = null;
try { photographer = new Photographer(); } catch { /* no 3D here: those entries go without a picture */ }
const photo = (build, ...how) => {
    if (!photographer) return null;
    try { return photographer.shoot(build(), ...how); } catch (err) { console.warn('No picture', err); return null; }
};
const nowhere = {};              // the creatures only have to stand still
const portrait = type => () => {
    const mob = type === Dragon ? new Dragon(nowhere, new THREE.Vector3()) : new type(nowhere, 0, 0, 0);
    if (mob.snack) mob.snack.forEach(part => { part.visible = false; });
    return mob.mesh;
};

// --- The page ---
const entries = [];

function section(id, title, intro) {
    const part = make('section');
    part.id = id;
    part.append(make('h2', '', title));
    if (intro) part.append(make('p', 'intro', intro));
    const list = make('div', 'list');
    part.append(list);
    $('content').append(part);
    const link = make('a', '', title);
    link.href = `#${id}`;
    $('sections').append(link);
    return { part, list, link };
}

// facts: small labels. lines: paragraphs, or [heading, text].
function entry({ list, part, link }, picture, name, lines, facts = []) {
    const card = make('article', 'card');
    const frame = make('div', 'picture');
    if (picture) frame.append(picture);
    const text = make('div', 'text');
    text.append(make('h3', '', name));
    for (const line of lines.filter(Boolean)) {
        const p = make('p');
        if (Array.isArray(line)) p.append(make('b', '', `${line[0]} `), line[1]); else p.textContent = line;
        text.append(p);
    }
    if (facts.length) {
        const row = make('div', 'facts');
        row.append(...facts.map(f => make('span', '', f)));
        text.append(row);
    }
    card.append(frame, text);
    list.append(card);
    entries.push({ card, part, link, words: `${card.textContent} ${part.querySelector('h2').textContent}`.toLowerCase() });
}

const capital = s => s.charAt(0).toUpperCase() + s.slice(1);

function build() {
    const textures = createBlockTextures();
    const icon = name => drawIcon(PLACEABLE.find(b => b.name === name), textures);
    const tool = name => drawToolIcon(WEAPONS.find(w => w.label === name));

    const start = section('start', 'How to play', PHONE_WORDS);
    const PICTURES = [() => icon('grass'), () => tool('Pickaxe'), () => icon('planks'), () => icon('dresser'), () => icon('door'), () => icon('spring_high'), () => photo(() => photographer.boxes(POWERUP_KINDS.strawberry.parts)), () => icon('bookshelf')];
    START.forEach(([name, text], i) => entry(start, PICTURES[i](), name, [text]));

    const modes = section('modes', 'Modes and seasons');
    const MODE_PICTURES = [() => tool('Sword'), () => icon('brick'), () => icon('leaves'), () => icon('radio')];
    MODES.forEach(([name, text], i) => entry(modes, MODE_PICTURES[i](), name, [text]));

    // The same tables as in the game, for the device you are on.
    const controls = section('controls', 'Controls');
    controls.list.className = 'tables';
    for (const [caption, rows] of CONTROLS) {
        const table = make('table');
        table.append(make('caption', '', caption));
        for (const [key, what] of rows) {
            const row = make('tr');
            row.append(make('th', '', key), make('td', '', what));
            table.append(row);
        }
        controls.list.append(table);
    }

    const tools = section('tools', 'Tools and weapons', 'Press X or Z to change tools, or choose one in the inventory (B). Left click uses it; hold the button to go on.');
    for (const w of WEAPONS) {
        const [what, how] = TOOLS[w.label];
        const fights = ['melee', 'smash', 'shoot', 'throw'].includes(w.kind);
        entry(tools, drawToolIcon(w), w.label, [what, ['How to use it:', how]], [fights ? 'Weapon' : 'Tool', ...(fights && w.damage ? [`Damage ${w.damage}`] : []), ...(w.kind === 'melee' || w.kind === 'smash' ? [`Reach ${w.reach} blocks`] : [])]);
    }

    const enemies = section('enemies', 'Enemies', 'They only come in Adventure mode. The numbers are for Normal; Easy is softer and Hard is harder. You have 100 energy.');
    const TYPES = { bunny: Bunny, hotdog: HotDog, slime: MustardSlime, evilfrog: EvilFrog, chili: ChiliSpitter, shadow: ShadowBunny, golem: StoneGolem, king: BunnyKing, dragon: Dragon };
    for (const [key, name, what, how] of ENEMIES) {
        const { health, damage, after, fry } = MOBS[key];
        const facts = key === 'dragon' ? [`Takes up to ${fry} energy`, 'Crossbow only'] : [damage ? `Takes ${damage} energy` : 'Harmless', `Health ${health}`];
        if (key !== 'dragon' && after > 0) facts.push(`Comes after ${after < 60 ? `${after} seconds` : `${Math.floor(after / 60)}:${String(after % 60).padStart(2, '0')} minutes`}`);
        entry(enemies, photo(portrait(TYPES[key]), key === 'dragon' ? 0.9 : 0.5, key === 'dragon' ? 1.35 : 1.15), name, [what, [key === 'hotdog' ? 'How to catch it:' : 'How to beat it:', how]], facts);
    }

    const animals = section('animals', 'Animals', TAB_HELP.Animals);
    for (const [key, type] of Object.entries(KINDS)) {
        const food = new type(nowhere, 0, 0, 0).food;
        entry(animals, photo(portrait(type), 0.55, 1.15) || icon(`egg_${key}`), capital(key), [ANIMALS[key], ['Likes to eat:', `${menuFor(key)}. And treats.`]], [food ? `Leaves ${POWERUP_KINDS[food].message.toLowerCase()} energy` : NOT_FOOD]);
    }
    const bird = [[0xFFFFFF, 0.2, 0.2, 0.62, 0, 0, 0], [0xF2A51F, 0.08, 0.07, 0.14, 0, 0.03, 0.38], [0xFFFFFF, 0.72, 0.05, 0.28, 0.42, 0.16, 0.03, 0.35], [0xFFFFFF, 0.72, 0.05, 0.28, -0.42, 0.16, 0.03, -0.35]];
    entry(animals, photo(() => photographer.boxes(bird), 0.6), 'Birds', [BIRD, ['Likes to eat:', 'seeds or worms. And treats.']], [`Leaves ${POWERUP_KINDS.drumstick.message.toLowerCase()} energy`]);

    const energy = section('energy', 'Energy and power-ups', ENERGY);
    for (const [name, kind] of Object.entries(POWERUP_KINDS)) {
        const picture = photo(() => photographer.boxes(kind.parts), 0.5);
        const label = kind.message.replace(/ [+\d].*/, '').toLowerCase();
        const gives = kind.message.match(/\+(\d+)/);
        const from = Object.entries(KINDS).find(([, type]) => new type(nowhere, 0, 0, 0).food === name);
        entry(energy, picture, capital(label), [POWERS[name] || `From a ${from ? from[0] : 'bird'}. Walk close and it flies to you.`], [gives ? `+${gives[1]} energy` : '10 seconds']);
    }

    // Every tab of the inventory, in the same order.
    for (const { title, category } of TABS) {
        if (title === 'Animals') continue;
        const tab = section(`tab-${title.toLowerCase().replace(/[^a-z]+/g, '-')}`, title, TAB_HELP[title]);
        for (const block of PLACEABLE.filter(b => b.category === category)) {
            entry(tab, drawIcon(block, textures), block.label, [block.food ? `${capital(eatersOf(block.food))}.` : textFor(block)]);
        }
    }
    photographer?.renderer.dispose();
}

const CONTROLS = [
    ['Keyboard and mouse', [['W A S D', 'Walk'], ['Mouse', 'Look'], ['R', 'Jump'], ['Shift', 'Run'], ['Left click', 'Use tool'], ['Right click', 'Place, feed, open, ride, use'], ['B', 'Inventory'], ['X / Z', 'Change tool'], ['Wheel, 1-9', 'Choose a block'], ['Middle click', 'Copy the block you point at'], ['F', 'Fly on or off'], ['E / Q', 'Up / down: flying and elevators'], ['U', 'Undo (Build mode)'], ['H', 'This guide'], ['M / N', 'Music / sound on or off'], [', / .', 'Music volume'], ['K', 'Next music track'], ['Esc', 'Menu']]],
    ['Phone and tablet', [['Left side', 'Drag to walk, pull far to run'], ['Right side', 'Drag to look'], ['Tool button', 'Use tool; hold and drag to aim'], ['Block button', 'Place, feed, open, ride, use'], ['Arrow up', 'Jump, swim, fly or ride up'], ['Arrow down', 'Fly or ride down'], ['FLY', 'Fly on or off'], ['Grid button', 'Inventory'], ['Bar below', 'Tap to choose a block'], ['UNDO', 'Take back (Build mode)']]],
    ['Controller', [['Left stick', 'Walk; press it to run'], ['Right stick', 'Look; press it to undo (Build mode)'], ['A', 'Jump, fly or ride up'], ['B', 'Inventory; fly or ride down'], ['X', 'Change tool'], ['Y', 'Fly on or off'], ['RT', 'Use tool'], ['LT', 'Place, feed, open, ride, use'], ['LB / RB', 'Choose a block'], ['Back', 'Inventory'], ['Start', 'Menu']]]
];

// --- Searching ---
function search() {
    const words = $('search').value.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = new Set();
    let count = 0;
    for (const e of entries) {
        const match = words.every(w => e.words.includes(w));
        e.card.hidden = !match;
        if (match) { count++; shown.add(e.part); }
    }
    for (const part of document.querySelectorAll('#content section')) part.hidden = words.length > 0 && !shown.has(part);
    $('found').textContent = words.length ? (count ? `${count} found` : 'Nothing found. Try another word.') : '';
}

build();
$('loading').remove();
$('search').addEventListener('input', search);
$('close').addEventListener('click', () => {
    window.close();
    // Opened as a normal page: then back to the game.
    setTimeout(() => { location.href = './'; }, 200);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('search').value) { $('search').value = ''; search(); } else window.close(); } });
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

// Shows in the list which part you are reading.
const links = new Map([...document.querySelectorAll('#sections a')].map(a => [a.hash.slice(1), a]));
const watcher = new IntersectionObserver(seen => {
    for (const { isIntersecting, target } of seen) {
        if (!isIntersecting) continue;
        links.forEach((a, id) => a.classList.toggle('here', id === target.id));
        const list = $('sections'), a = links.get(target.id);
        // Only the list moves, never the page.
        list.scrollTo({ top: a.offsetTop - list.clientHeight / 2, left: a.offsetLeft - list.clientWidth / 2 });
    }
}, { rootMargin: '-20% 0px -75% 0px' });
document.querySelectorAll('#content section').forEach(part => watcher.observe(part));
