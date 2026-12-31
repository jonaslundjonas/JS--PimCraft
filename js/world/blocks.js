// To add a block: add a tile and one entry in ITEMS. The inventory, textures
// and saves follow. Shapes with several positions (doors, stairs) are made below.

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
    // Plants are only decoration: they grow on grass and are not blocks.
    plant_grass:  { plant: 'grass' },
    plant_tall:   { plant: 'tall' },
    plant_red:    { plant: 'flower', color: '#FF4A5C' },
    plant_yellow: { plant: 'flower', color: '#FFD93B' },
    plant_blue:   { plant: 'flower', color: '#7FA8FF' },
    plant_shroom: { plant: 'mushroom', color: '#E8413A' }
};

export const CATEGORIES = ['Building', 'House', 'Nature', 'Light and liquid', 'Colors', 'Explosives'];

// tiles: one name for all faces, or { top, side, bottom, front }.
// Optional: light (lamp color), blast (size of the explosion), slippery, bouncy, burns, soft (a shovel digs it fast).
const ITEMS = [
    // Nature
    { name: 'grass', cat: 2, soft: true, tiles: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' } },
    { name: 'dirt', cat: 2, soft: true },
    { name: 'stone', cat: 2 },
    { name: 'wood', cat: 2, label: 'Oak log', log: true, tiles: { top: 'wood_top', side: 'wood', bottom: 'wood_top' } },
    { name: 'leaves', cat: 2 },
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
    { name: 'lamp', cat: 3, layer: 'glow', light: 0xFFF0C8 },
    { name: 'tnt', cat: 5, label: 'TNT', blast: 4, tiles: { top: 'tnt_top', side: 'tnt', bottom: 'tnt_top' } },
    { name: 'mega_tnt', cat: 5, label: 'Mega TNT', blast: 7.5, tiles: { top: 'mega_tnt_top', side: 'mega_tnt', bottom: 'mega_tnt_top' } }
];

export const AIR = 0;
export const LAYERS = ['opaque', 'glass', 'glow', 'cutout', 'liquid'];

// Ids are only used in memory. Saves store names, so the order may change.
export const BLOCKS = [null];
export const ID = { air: AIR };

const NICE = name => { const s = name.replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };

function add(def) {
    if (BLOCKS.length > 255) throw new Error('Too many blocks: ids are stored in one byte');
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
        faces: [side, side, top, bottom, side, side],   // +x -x +y -y +z -z
        color: TILES[def.name === 'grass' || def.name === 'snow_grass' ? top : side].color,
        light: def.light || 0,
        blast: def.blast || 0,
        boxes,                                      // null for a whole cube
        faceUV: def.faceUV || null,
        solid: def.solid !== false,                 // you cannot walk through it
        full: !boxes && !def.liquid && (layer === 'opaque' || layer === 'glow'),   // hides what is behind it
        liquid: def.liquid || null,
        level: def.level || 0,                      // liquids: height of the flow; 0 for a source
        kind: def.kind || 'cube',
        dir: def.dir ?? -1,
        open: !!def.open,
        upper: !!def.upper,
        support: def.support || null,               // falls off when the block over there is gone
        climb: !!def.climb,
        slippery: !!def.slippery, bouncy: !!def.bouncy, burns: !!def.burns,
        soft: !!def.soft, log: !!def.log,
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

// Liquids: a source never runs dry; flows get lower the further they run.
export const LIQUIDS = {
    water: { levels: 5, delay: 0.16, layer: 'liquid', cat: 3 },
    lava: { levels: 3, delay: 0.5, layer: 'glow', cat: 3, light: 0xFF6A00, burns: true }
};
for (const [name, l] of Object.entries(LIQUIDS)) {
    for (let level = 0; level <= l.levels; level++) {
        add({ ...l, name: level ? `${name}_${level}` : name, item: name, label: NICE(name), cat: level ? -1 : l.cat, tiles: name, liquid: name, solid: false, level, kind: 'liquid' });
    }
}
// How high the surface stands, 0..1.
export function liquidHeight(block) {
    return block.level === 0 ? 0.88 : 0.12 + 0.7 * block.level / LIQUIDS[block.liquid].levels;
}

// What can be chosen in the inventory, by category.
export const PLACEABLE = BLOCKS.slice(1).filter(b => b.category >= 0);

export function blockName(id) { return id === AIR ? 'air' : BLOCKS[id].name; }
export function isKnownBlock(name) { return Object.prototype.hasOwnProperty.call(ID, name); }
