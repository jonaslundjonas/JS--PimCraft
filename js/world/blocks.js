// To add a block: add a tile and one entry in ITEMS. The inventory, textures
// and saves follow. Shapes with several positions (doors, stairs) are made below.

import { FOODS } from './food.js';
import { MACHINES_TAB, addMachines } from './machines.js';
import { PICTURES, TABS_OF, addFurniture } from './furniture.js';

export const TILES = {
    grass_top:   { color: '#63AD52', style: 'grass' },
    grass_side:  { color: '#6B543E', style: 'grass_side' },
    dirt:        { color: '#6B543E' },
    stone:       { color: '#85868C', style: 'stone' },
    wood:        { color: '#6B4A35', style: 'bark' },
    wood_top:    { color: '#A97E52', style: 'rings' },
    birch:       { color: '#E6E2D6', style: 'birch' },
    birch_top:   { color: '#D9C08C', style: 'rings' },
    leaves:      { color: '#3A7D31', style: 'leaves' },
    brick:       { color: '#A05040', style: 'brick' },
    glass:       { color: '#CDEBFA', style: 'glass', alpha: 0.22 },
    glass_blue:  { color: '#3F7DE8', style: 'glass', alpha: 0.5 },
    glass_red:   { color: '#E8413A', style: 'glass', alpha: 0.5 },
    glass_green: { color: '#3FB65A', style: 'glass', alpha: 0.5 },
    glass_yellow:{ color: '#FFD93B', style: 'glass', alpha: 0.5 },
    window:      { color: '#CDEBFA', style: 'window', alpha: 0.25 },
    stone_dark:  { color: '#565860', style: 'stone' },
    stone_black: { color: '#26262E', style: 'stone' },
    red:         { color: '#D22B2B' },
    blue:        { color: '#0000CD' },
    orange:      { color: '#FF8C00' },
    purple:      { color: '#800080' },
    glowstone:   { color: '#FFD700', style: 'glow' },
    planks:      { color: '#B8864B', style: 'planks' },
    planks_dark: { color: '#6E4A2E', style: 'planks' },
    planks_birch:{ color: '#DCC48E', style: 'planks' },
    cobble:      { color: '#8A8A8A', style: 'cobble' },
    mossy:       { color: '#7E8C6E', style: 'cobble', moss: true },
    stone_bricks:{ color: '#8B8D94', style: 'stone_bricks' },
    sandstone:   { color: '#DCC98C', style: 'sandstone' },
    sand:        { color: '#E3D08F' },
    gravel:      { color: '#8D8580', style: 'gravel' },
    clay:        { color: '#A3ABB8' },
    snow:        { color: '#F4F8FF' },
    snow_side:   { color: '#6B543E', style: 'snow_side' },
    ice:         { color: '#9FD8F5', style: 'glass', alpha: 0.72 },
    marble:      { color: '#E8E4DC', style: 'marble' },
    obsidian:    { color: '#1B1229', style: 'obsidian' },
    coal_ore:    { color: '#85868C', style: 'ore', gem: ['#1E1E24', '#3A3A44'] },
    iron_ore:    { color: '#85868C', style: 'ore', gem: ['#D9A98A', '#F0CDB4'] },
    gold_ore:    { color: '#85868C', style: 'ore', gem: ['#F2B90F', '#FFE066'] },
    diamond_ore: { color: '#85868C', style: 'ore', gem: ['#3FE0E8', '#C4FBFF'] },
    gold:        { color: '#F2B90F', style: 'metal' },
    iron:        { color: '#D8DCE2', style: 'metal' },
    diamond:     { color: '#5DE6EE', style: 'metal' },
    crystal:     { color: '#40E0FF', style: 'crystal' },
    lava:        { color: '#FF5A00', style: 'lava' },
    water:       { color: '#2F7FE0', style: 'water', alpha: 0.66 },
    jelly:       { color: '#FF5FA8', style: 'jelly', alpha: 0.8 },
    bookshelf:   { color: '#B8864B', style: 'books' },
    hay:         { color: '#D9B23A', style: 'hay' },
    hay_top:     { color: '#D9B23A', style: 'rings' },
    pumpkin:     { color: '#E8801F', style: 'pumpkin' },
    pumpkin_face:{ color: '#E8801F', style: 'pumpkin', face: true },
    roof:        { color: '#B5402F', style: 'roof' },
    lamp:        { color: '#FFF0C0', style: 'lamp' },
    green:       { color: '#2E9E3A' },
    yellow:      { color: '#F7E12E' },
    pink:        { color: '#FF8FC0' },
    cyan:        { color: '#1FC7C7' },
    white:       { color: '#FFFFFF' },
    door_low:    { color: '#A8743C', style: 'door' },
    door_up:     { color: '#A8743C', style: 'door', upper: true },
    ladder:      { color: '#A8743C', style: 'ladder' },
    torch:       { color: '#7A5236', style: 'torch' },
    tnt:         { color: '#D8322A', style: 'tnt' },
    tnt_top:     { color: '#D8322A', style: 'tnt', top: true },
    mega_tnt:    { color: '#5B2A9C', style: 'tnt' },
    mega_tnt_top:{ color: '#5B2A9C', style: 'tnt', top: true },
    leaves_blossom: { color: '#F2A3C4', style: 'leaves', shades: ['#F7BBD3', '#E88AB2', '#FFD3E3', '#D9759F', '#6FB552', '#FFFFFF'] },
    leaves_autumn:  { color: '#D9641E', style: 'leaves', shades: ['#C24E18', '#E8842A', '#F2A33A', '#A83A18', '#8A2F14', '#FFC24A'] },
    leaves_gold:    { color: '#E8B52A', style: 'leaves', shades: ['#D49A1E', '#F2CB4A', '#FFDF70', '#B9821A', '#97660F', '#FFF0A0'] },
    leaves_snow:    { color: '#E6EEF5', style: 'leaves', shades: ['#FFFFFF', '#D3E0EA', '#F4F8FF', '#B9CBD8', '#4F7A5A', '#FFFFFF'] },
    leaves_birch:   { color: '#6DA244', style: 'leaves', shades: ['#5C9138', '#83B858', '#96CC68', '#4B7D2E', '#3C6825', '#B5E085'] },
    leaves_spruce:  { color: '#2C5B45', style: 'leaves', shades: ['#234E3A', '#36705A', '#417F62', '#1B4030', '#142F24', '#5A9A7C'] },
    leaves_jungle:  { color: '#2E8A2A', style: 'leaves', shades: ['#247A22', '#3FA336', '#55BD45', '#1C641C', '#134A14', '#86DB62'] },
    leaves_acacia:  { color: '#7C9A35', style: 'leaves', shades: ['#6A862B', '#92B145', '#A6C656', '#566F22', '#43581A', '#C4DE78'] },
    grass_autumn:      { color: '#A8903C', style: 'grass', shades: ['rgba(230,170,60,0.22)', 'rgba(110,70,20,0.18)', 'rgba(210,120,40,0.2)'] },
    grass_side_autumn: { color: '#6B543E', style: 'grass_side', cap: ['#8F7A32', '#A8903C'] },
    spruce:      { color: '#4A3524', style: 'bark' },
    acacia:      { color: '#7D6A5A', style: 'bark' },
    acacia_top:  { color: '#C2703A', style: 'rings' },
    cactus:      { color: '#3F8F3A', style: 'cactus' },
    cactus_top:  { color: '#5BAF4C', style: 'rings' },
    red_sand:    { color: '#C96A33' },
    terracotta:  { color: '#A5583A', style: 'clay' },
    terracotta_light: { color: '#D09A6A', style: 'clay' },
    terracotta_dark:  { color: '#6E3A2A', style: 'clay' },
    fence_white: { color: '#F2EFE6', style: 'planks' },
    // Furniture: plain surfaces that get their color from the model.
    plain:       { color: '#FFFFFF', style: 'plain' },
    timber:      { color: '#FFFFFF', style: 'timber' },
    cloth:       { color: '#FFFFFF', style: 'cloth' },
    rug:         { color: '#FFFFFF', style: 'rug' },
    glow_warm:   { color: '#FFE3A8', style: 'plain' },
    glow_hot:    { color: '#FF5A1E', style: 'plain' },
    wallpaper_blue:  { color: '#8FB4DC', style: 'wallpaper', print: '#DCE9F7' },
    wallpaper_rose:  { color: '#E8A9B4', style: 'wallpaper', print: '#FBE4E8' },
    wallpaper_green: { color: '#9CC49A', style: 'wallpaper', print: '#E6F3DF' },
    wallpaper_cream: { color: '#EAD9B5', style: 'wallpaper', print: '#C9A56A' },
    parquet:     { color: '#B9824A', style: 'parquet' },
    floor_tiles: { color: '#F4F6F8', style: 'tiles', print: '#39424E' },
    bath_tiles:  { color: '#DDF0F5', style: 'tiles', print: '#8CC7DB' },
    water_spring:{ color: '#85868C', style: 'spring', liquid: ['#2F7FE0', '#9CCBFF'] },
    lava_spring: { color: '#45464E', style: 'spring', liquid: ['#FF5A00', '#FFD24A'] },
    egg_cow:     { animal: 'cow' },
    egg_pig:     { animal: 'pig' },
    egg_sheep:   { animal: 'sheep' },
    egg_chicken: { animal: 'chicken' },
    egg_rabbit:  { animal: 'rabbit' },
    egg_llama:   { animal: 'llama' },
    egg_fish:    { animal: 'fish' },
    egg_frog:    { animal: 'frog' },
    egg_turtle:  { animal: 'turtle' },
    egg_panda:   { animal: 'panda' },
    egg_monkey:  { animal: 'monkey' },
    egg_dachshund: { animal: 'dachshund' },
    egg_cat:     { animal: 'cat' },
    plant_dead:   { plant: 'dead' },
    plant_fern:   { plant: 'fern' },
    // Plants are only decoration: they grow on grass and are not blocks.
    plant_grass:  { plant: 'grass' },
    plant_tall:   { plant: 'tall' },
    plant_red:    { plant: 'flower', color: '#FF4A5C' },
    plant_yellow: { plant: 'flower', color: '#FFD93B' },
    plant_blue:   { plant: 'flower', color: '#7FA8FF' },
    plant_shroom: { plant: 'mushroom', color: '#E8413A' }
};

for (const [name, { art }] of Object.entries(FOODS)) TILES[`food_${name}`] = { art };
for (const [name, art] of Object.entries(PICTURES)) TILES[name] = { art, grid: 16 };

function NICE(name) { const s = name.replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }

// The tabs of the inventory, after Tools. category is the cat number used below.
export const TABS = [
    { title: 'Animals', category: 6 }, { title: 'Food', category: 9 }, { title: 'Building', category: 0 }, { title: 'House', category: 1 },
    { title: 'Living room', category: TABS_OF.sit }, { title: 'Bedroom', category: TABS_OF.sleep }, { title: 'Kitchen + bath', category: TABS_OF.kitchen }, { title: 'Decoration', category: TABS_OF.decor }, { title: 'Moving tools', category: MACHINES_TAB },
    { title: 'Fences', category: 8 }, { title: 'Water + lava', category: 7 }, { title: 'Light', category: 3 },
    { title: 'TNT', category: 5 }, { title: 'Nature', category: 2 }, { title: 'Colors', category: 4 }
];

// tiles: one name for all faces, or { top, side, bottom, front }.
// Optional: light (lamp color), blast (size of the explosion), slippery, bouncy, soft (a shovel digs it fast).
const ITEMS = [
    // Nature
    { name: 'grass', cat: 2, soft: true, tiles: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' } },
    { name: 'dirt', cat: 2, soft: true },
    { name: 'stone', cat: 2 },
    { name: 'wood', cat: 2, label: 'Oak log', log: true, tiles: { top: 'wood_top', side: 'wood', bottom: 'wood_top' } },
    { name: 'leaves', cat: 2, leafy: true },
    { name: 'brick', cat: 0, label: 'Bricks' },
    { name: 'glass', cat: 1, layer: 'glass' },
    { name: 'stone_dark', cat: 2, label: 'Dark stone' },
    { name: 'stone_black', cat: 2, label: 'Black stone' },
    { name: 'red', cat: 4 },
    { name: 'blue', cat: 4 },
    { name: 'orange', cat: 4 },
    { name: 'purple', cat: 4 },
    { name: 'glowstone', cat: 3, layer: 'glow', light: 0xFFD860 },
    { name: 'planks', cat: 0, label: 'Oak planks' },
    { name: 'cobble', cat: 0, label: 'Cobblestone' },
    { name: 'sand', cat: 2, soft: true },
    { name: 'snow', cat: 2, soft: true },
    { name: 'ice', cat: 2, layer: 'glass', slippery: true },
    { name: 'marble', cat: 0 },
    { name: 'gold', cat: 0, label: 'Gold block' },
    { name: 'crystal', cat: 3, layer: 'glow', light: 0x40E0FF },
    { name: 'jelly', cat: 2, layer: 'glass', bouncy: true },
    { name: 'green', cat: 4 },
    { name: 'yellow', cat: 4 },
    { name: 'pink', cat: 4 },
    { name: 'cyan', cat: 4 },
    { name: 'white', cat: 4 },
    { name: 'birch', cat: 2, label: 'Birch log', log: true, tiles: { top: 'birch_top', side: 'birch', bottom: 'birch_top' } },
    { name: 'planks_dark', cat: 0, label: 'Dark planks' },
    { name: 'planks_birch', cat: 0, label: 'Birch planks' },
    { name: 'mossy', cat: 0, label: 'Mossy cobblestone' },
    { name: 'stone_bricks', cat: 0 },
    { name: 'sandstone', cat: 0 },
    { name: 'gravel', cat: 2, soft: true },
    { name: 'clay', cat: 2, soft: true },
    { name: 'snow_grass', cat: 2, label: 'Snowy ground', soft: true, tiles: { top: 'snow', side: 'snow_side', bottom: 'dirt' } },
    { name: 'obsidian', cat: 2 },
    { name: 'coal_ore', cat: 2 },
    { name: 'iron_ore', cat: 2 },
    { name: 'gold_ore', cat: 2 },
    { name: 'diamond_ore', cat: 2 },
    { name: 'iron', cat: 0, label: 'Iron block' },
    { name: 'diamond', cat: 0, label: 'Diamond block' },
    { name: 'glass_blue', cat: 1, label: 'Blue glass', layer: 'glass' },
    { name: 'glass_red', cat: 1, label: 'Red glass', layer: 'glass' },
    { name: 'glass_green', cat: 1, label: 'Green glass', layer: 'glass' },
    { name: 'glass_yellow', cat: 1, label: 'Yellow glass', layer: 'glass' },
    { name: 'bookshelf', cat: 1, tiles: { top: 'planks', side: 'bookshelf', bottom: 'planks' } },
    { name: 'hay', cat: 2, tiles: { top: 'hay_top', side: 'hay', bottom: 'hay_top' } },
    { name: 'pumpkin', cat: 3, label: 'Pumpkin lantern', layer: 'glow', light: 0xFFA040, tiles: { top: 'pumpkin', side: 'pumpkin_face', bottom: 'pumpkin' } },
    { name: 'roof', cat: 1, label: 'Roof tiles' },
    ...['wallpaper_blue', 'wallpaper_rose', 'wallpaper_green', 'wallpaper_cream'].map(name => ({ name, cat: 1, label: `${NICE(name.slice(10))} wallpaper` })),
    { name: 'parquet', cat: 1, label: 'Parquet floor' },
    { name: 'floor_tiles', cat: 1, label: 'Checkered floor' },
    { name: 'bath_tiles', cat: 1, label: 'Bathroom tiles' },
    { name: 'lamp', cat: 3, layer: 'glow', light: 0xFFF0C8 },
    { name: 'leaves_birch', cat: 2, label: 'Birch leaves', leafy: true },
    { name: 'leaves_spruce', cat: 2, label: 'Spruce leaves', leafy: true },
    { name: 'leaves_jungle', cat: 2, label: 'Jungle leaves', leafy: true },
    { name: 'leaves_acacia', cat: 2, label: 'Acacia leaves', leafy: true },
    { name: 'spruce', cat: 2, label: 'Spruce log', log: true, tiles: { top: 'wood_top', side: 'spruce', bottom: 'wood_top' } },
    { name: 'acacia', cat: 2, label: 'Acacia log', log: true, tiles: { top: 'acacia_top', side: 'acacia', bottom: 'acacia_top' } },
    { name: 'cactus', cat: 2, log: true, tiles: { top: 'cactus_top', side: 'cactus', bottom: 'cactus_top' } },
    { name: 'red_sand', cat: 2, soft: true },
    { name: 'terracotta', cat: 0 },
    { name: 'terracotta_light', cat: 0, label: 'Light terracotta' },
    { name: 'terracotta_dark', cat: 0, label: 'Dark terracotta' },
    { name: 'water_spring', cat: 7, label: 'Water spring (never runs dry)', spring: 'water' },
    { name: 'lava_spring', cat: 7, label: 'Lava spring (never runs dry)', spring: 'lava' },
    { name: 'tnt', cat: 5, label: 'TNT', blast: 4, tiles: { top: 'tnt_top', side: 'tnt', bottom: 'tnt_top' } },
    { name: 'mega_tnt', cat: 5, label: 'Mega TNT', blast: 7.5, tiles: { top: 'mega_tnt_top', side: 'mega_tnt', bottom: 'mega_tnt_top' } }
];

export const AIR = 0;
export const LAYERS = ['opaque', 'glass', 'glow', 'cutout', 'liquid', 'lava'];

// Ids are only used in memory. Saves store names, so the order may change.
export const BLOCKS = [null];
export const ID = { air: AIR };


// Which sounds a block makes.
function materialOf({ name, tiles, layer = 'opaque', log, leafy, soft, liquid, sound }) {
    if (sound) return sound;
    const what = typeof tiles === 'string' ? tiles : name;
    if (liquid || /^(egg|food)_/.test(name)) return null;
    if (/^snow/.test(what)) return 'snow';
    if (/^(grass|dirt)$/.test(what)) return 'grass';
    if (soft) return 'sand';
    if (leafy || what === 'hay') return 'leaf';
    if (name === 'jelly') return 'jelly';
    if (log || /planks|door|ladder|torch|parquet|fence_white|bookshelf|tnt|pumpkin/.test(what)) return 'wood';
    if (/^(gold|iron|diamond)$/.test(what)) return 'metal';
    return layer === 'glass' || layer === 'glow' ? 'glass' : 'stone';
}

function add(def) {
    if (BLOCKS.length > 65535) throw new Error('Too many blocks: ids are stored in two bytes');
    const t = def.tiles || def.name;
    const top = t.top || t, side = t.side || t, bottom = t.bottom || t;
    for (const tile of [top, side, bottom]) if (!TILES[tile]) throw new Error(`No tile ${tile} for ${def.name}`);
    const layer = def.layer || 'opaque';
    const boxes = def.boxes || null;
    const block = {
        id: BLOCKS.length,
        name: def.name,
        label: def.label || NICE(def.name),
        category: def.cat ?? -1,                    // -1: not shown in the inventory
        item: def.item || def.name,                 // what you hold to place this
        layer,
        material: materialOf(def),                  // for the sounds; null makes none
        faces: [side, side, top, bottom, side, side],   // +x -x +y -y +z -z
        color: def.hex !== undefined ? `#${def.hex.toString(16).padStart(6, '0')}` : TILES[def.name === 'grass' || def.name === 'snow_grass' ? top : side].color || '#ffffff',
        light: def.light || 0,
        shine: def.shine || 1,                      // how strong the light is; 1 for glowstone
        blast: def.blast || 0,
        boxes,                                      // null for a whole cube
        faceUV: def.faceUV || null,
        solid: def.solid !== false,                 // you cannot walk through it
        full: !boxes && !def.liquid && !def.animal && !def.food && (layer === 'opaque' || layer === 'glow'),   // hides what is behind it
        liquid: def.liquid || null,
        level: def.level || 0,                      // liquids: height of the flow; 0 for a source
        kind: def.kind || 'cube',
        dir: def.dir ?? -1,
        open: !!def.open,
        upper: !!def.upper,
        support: def.support || null,               // falls off when the block over there is gone
        climb: !!def.climb,
        slippery: !!def.slippery, bouncy: !!def.bouncy,
        soft: !!def.soft, log: !!def.log, leafy: !!def.leafy,
        spring: def.spring || null,                 // the liquid that keeps pouring out
        animal: def.animal || null,                 // not a block: puts an animal in the world
        food: def.food || null,                     // not a block: something for the animals to eat
        furniture: def.furniture || null,           // see furniture.js
        shapes: def.shapes || null, joins: def.joins || null,
        walls: def.walls || null,                   // what you bump into, when that is simpler than what you see
        pair: def.pair || null,                     // the other half: { step, name, first }
        swap: def.swap || null,                     // what it becomes when you switch it on or off
        use: def.use || null, seat: def.seat || 0,
        machine: def.machine || null,               // see machines.js
        icon: def.icon || null, help: def.help || '',
        connects: !!def.connects,                   // a fence: its shape depends on the neighbours
        tall: !!def.tall,                           // too high to step or hop over
        flatIcon: def.flatIcon || null
    };
    ID[def.name] = block.id;
    BLOCKS.push(block);
    return block;
}

// --- Shapes. Directions: 0 north (-z), 1 east (+x), 2 south (+z), 3 west (-x) ---
export const DIRECTIONS = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
const SIDES = ['n', 'e', 's', 'w'];

// Turns a box around the middle of the block, a quarter at a time.
function turn([x0, y0, z0, x1, y1, z1], quarters) {
    for (let i = 0; i < quarters; i++) [x0, z0, x1, z1] = [1 - z1, x0, 1 - z0, x1];
    return [x0, y0, z0, x1, y1, z1];
}

ITEMS.forEach(add);

// Stairs and slabs in several materials. The plain name is the inventory item.
const SHAPED = [['planks', 'Oak'], ['planks_dark', 'Dark'], ['cobble', 'Cobblestone'], ['stone_bricks', 'Stone brick'], ['brick', 'Brick'], ['roof', 'Roof']];
for (const [tile, label] of SHAPED) {
    const stairs = `stairs_${tile}`, slab = `slab_${tile}`;
    SIDES.forEach((s, dir) => add({
        name: dir ? `${stairs}_${s}` : stairs, item: stairs, cat: dir ? -1 : 1, label: `${label} stairs`,
        tiles: tile, kind: 'stairs', dir,
        boxes: [[0, 0, 0, 1, 0.5, 1], turn([0, 0.5, 0, 1, 1, 0.5], dir)]
    }));
    add({ name: slab, cat: 1, label: `${label} slab`, tiles: tile, kind: 'slab', boxes: [[0, 0, 0, 1, 0.5, 1]] });
    add({ name: `${slab}_top`, item: slab, label: `${label} slab`, tiles: tile, kind: 'slab', upper: true, boxes: [[0, 0.5, 0, 1, 1, 1]] });
}

// A door is two blocks high and has an open and a closed position.
SIDES.forEach((s, dir) => {
    for (const upper of [false, true]) {
        for (const open of [false, true]) {
            const first = dir === 0 && !upper && !open;
            add({
                name: first ? 'door' : `door_${s}_${upper ? 'up' : 'low'}${open ? '_open' : ''}`,
                item: 'door', label: 'Door', cat: first ? 1 : -1, kind: 'door', dir, upper, open, flatIcon: ['door_up', 'door_low'],
                tiles: upper ? 'door_up' : 'door_low', layer: 'cutout',
                boxes: [turn(open ? [0, 0, 0, 0.1875, 1, 1] : [0, 0, 0.8125, 1, 1, 1], dir)]
            });
        }
    }
});
SIDES.slice(0, 2).forEach((s, dir) => add({
    name: dir ? 'window_e' : 'window', item: 'window', label: 'Window', cat: dir ? -1 : 1, kind: 'window', dir,
    tiles: 'window', layer: 'glass', boxes: [turn([0, 0, 0.4375, 1, 1, 0.5625], dir)], flatIcon: ['window']
}));
SIDES.forEach((s, dir) => add({
    name: dir ? `ladder_${s}` : 'ladder', item: 'ladder', label: 'Ladder', cat: dir ? -1 : 1, kind: 'ladder', dir,
    tiles: 'ladder', layer: 'cutout', solid: false, climb: true, support: DIRECTIONS[dir],
    boxes: [turn([0, 0, 0.02, 1, 1, 0.08], dir)], flatIcon: ['ladder']
}));
const TORCH = { item: 'torch', label: 'Torch', kind: 'torch', tiles: 'torch', layer: 'glow', solid: false, light: 0xFFB050, faceUV: [0.4375, 0, 0.5625, 0.625], flatIcon: ['torch'] };
add({ ...TORCH, name: 'torch', cat: 3, support: [0, -1, 0], boxes: [[0.4375, 0, 0.4375, 0.5625, 0.625, 0.5625]] });
SIDES.forEach((s, dir) => add({
    ...TORCH, name: `torch_${s}`, dir, support: DIRECTIONS[dir], boxes: [turn([0.4375, 0.2, 0.02, 0.5625, 0.825, 0.145], dir)]
}));

// Fences join up with fences, gates and walls next to them. For each combination
// of neighbours (one bit per direction) the shape is worked out once.
const FENCE_SHAPES = [], FENCE_WALLS = [], WALL_SHAPES = [];
for (let mask = 0; mask < 16; mask++) {
    const fence = [[0.375, 0, 0.375, 0.625, 1, 0.625]], wall = [[0.25, 0, 0.25, 0.75, 1, 0.75]], stop = [[0.375, 0, 0.375, 0.625, 1.5, 0.625]];
    for (let dir = 0; dir < 4; dir++) {
        if (!(mask & (1 << dir))) continue;
        fence.push(turn([0.4375, 0.36, 0, 0.5625, 0.54, 0.375], dir), turn([0.4375, 0.72, 0, 0.5625, 0.9, 0.375], dir));
        wall.push(turn([0.3125, 0, 0, 0.6875, 0.85, 0.25], dir));
        stop.push(turn([0.375, 0, 0, 0.625, 1.5, 0.375], dir));
    }
    FENCE_SHAPES.push(fence); WALL_SHAPES.push(wall); FENCE_WALLS.push(stop);
}
for (const [name, label, tile] of [['fence', 'Oak fence', 'planks'], ['fence_dark', 'Dark fence', 'planks_dark'], ['fence_white', 'White fence', 'fence_white'], ['wall_cobble', 'Cobblestone wall', 'cobble']]) {
    add({ name, label, cat: 8, tiles: tile, kind: 'fence', connects: true, tall: true, boxes: FENCE_SHAPES[0] });
}
SIDES.slice(0, 2).forEach((s, dir) => {
    for (const open of [false, true]) {
        const bars = open
            ? [[0, 0.3, 0.44, 0.125, 1, 0.56], [0.875, 0.3, 0.44, 1, 1, 0.56], [0, 0.4, 0, 0.1, 0.9, 0.44], [0.9, 0.4, 0, 1, 0.9, 0.44]]
            : [[0, 0.3, 0.44, 0.125, 1, 0.56], [0.875, 0.3, 0.44, 1, 1, 0.56], [0.125, 0.4, 0.46, 0.875, 0.55, 0.54], [0.125, 0.75, 0.46, 0.875, 0.9, 0.54], [0.42, 0.55, 0.46, 0.58, 0.75, 0.54]];
        add({
            name: dir || open ? `gate_${s}${open ? '_open' : ''}` : 'gate', item: 'gate', label: 'Fence gate', cat: dir || open ? -1 : 8,
            kind: 'gate', dir, open, tiles: 'planks', solid: !open, tall: true, boxes: bars.map(b => turn(b, dir))
        });
    }
});

function fenceMask(get, x, y, z) {
    let mask = 0;
    DIRECTIONS.forEach(([dx, , dz], dir) => {
        const other = BLOCKS[get(x + dx, y, z + dz)];
        if (other && (other.connects || other.kind === 'gate' || other.full)) mask |= 1 << dir;
    });
    return mask;
}

// Which neighbours are the same? A row only looks left and right.
function joinMask(block, get, x, y, z) {
    const same = dir => BLOCKS[get(x + DIRECTIONS[dir % 4][0], y, z + DIRECTIONS[dir % 4][2])]?.item === block.item;
    const alike = dir => get(x + DIRECTIONS[dir % 4][0], y, z + DIRECTIONS[dir % 4][2]) === block.id;
    if (block.joins === 'row') return alike(block.dir + 3) + alike(block.dir + 1) * 2;
    return same(0) + same(1) * 2 + same(2) * 4 + same(3) * 8;
}

// The boxes you see; get(x, y, z) gives a block id.
export function shapeOf(block, get, x, y, z) {
    if (block.shapes) return block.shapes[joinMask(block, get, x, y, z)];
    if (!block.connects) return block.boxes;
    return (block.name === 'wall_cobble' ? WALL_SHAPES : FENCE_SHAPES)[fenceMask(get, x, y, z)];
}
const GATE_WALLS = [[[0, 0, 0.4, 1, 1.5, 0.6]], [[0.4, 0, 0, 0.6, 1.5, 1]]];
// The boxes you bump into: fences count as one and a half blocks high.
export function wallsOf(block, get, x, y, z) {
    if (block.walls) return block.walls;
    if (block.connects) return FENCE_WALLS[fenceMask(get, x, y, z)];
    return block.kind === 'gate' ? GATE_WALLS[block.dir] : block.boxes;
}

// Animals sit in the inventory like blocks, but come alive when placed.
for (const animal of ['cow', 'pig', 'sheep', 'chicken', 'rabbit', 'llama', 'frog', 'fish', 'turtle', 'panda', 'monkey', 'dachshund', 'cat']) {
    add({ name: `egg_${animal}`, label: NICE(animal), cat: 6, kind: 'egg', animal, solid: false, layer: 'cutout', flatIcon: [`egg_${animal}`] });
}

// So does their food, see food.js.
for (const [food, { label }] of Object.entries(FOODS)) {
    add({ name: `food_${food}`, label, cat: 9, kind: 'food', food, solid: false, layer: 'cutout', flatIcon: [`food_${food}`] });
}

addFurniture(add);
addMachines(add);
// The boxes you can point at: chairs and the like have no holes between the legs.
export const aimOf = (block, get, x, y, z) => block.walls || shapeOf(block, get, x, y, z);

// Liquids: a source never runs dry; flows get lower the further they run.
// levels: how far it runs. look: how far it searches for an edge to run to.
// endless: two sources next to each other make a third.
export const LIQUIDS = {
    water: { levels: 7, delay: 0.2, look: 4, endless: true, layer: 'liquid', cat: 7 },
    lava: { levels: 3, delay: 0.8, look: 2, layer: 'lava', cat: 7, light: 0xFF6A00 }
};
for (const [name, l] of Object.entries(LIQUIDS)) {
    for (let level = 0; level <= l.levels; level++) {
        add({ ...l, name: level ? `${name}_${level}` : name, item: name, label: NICE(name), cat: level ? -1 : l.cat, tiles: name, liquid: name, solid: false, level, kind: 'liquid' });
    }
}
// How high the surface stands, 0..1.
export function liquidHeight(block) {
    return block.level === 0 ? 0.88 : 0.88 * block.level / (LIQUIDS[block.liquid].levels + 1);
}

// What can be chosen in the inventory, by category.
export const PLACEABLE = BLOCKS.slice(1).filter(b => b.category >= 0);

export function blockName(id) { return id === AIR ? 'air' : BLOCKS[id].name; }
export function isKnownBlock(name) { return Object.prototype.hasOwnProperty.call(ID, name); }
