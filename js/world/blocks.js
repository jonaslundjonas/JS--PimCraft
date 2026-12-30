// To add a block: add one entry here. The toolbar, textures and saves follow.
// tiles: one name for all faces, or { top, side, bottom }.
// Optional: light (lamp color), slippery, bouncy, burns.
export const TILES = {
    grass_top:   { color: '#5C9E65' },
    grass_side:  { color: '#4E804A' },
    dirt:        { color: '#6B543E' },
    stone:       { color: '#7D7D7D' },
    wood:        { color: '#5C4033' },
    leaves:      { color: '#2D5A27' },
    brick:       { color: '#A05040', style: 'brick' },
    glass:       { color: '#ADD8E6', style: 'glass' },
    stone_dark:  { color: '#555555' },
    stone_black: { color: '#222222' },
    red:         { color: '#D22B2B' },
    blue:        { color: '#0000CD' },
    orange:      { color: '#FF8C00' },
    purple:      { color: '#800080' },
    glowstone:   { color: '#FFD700', style: 'glow' },
    planks:      { color: '#B8864B', style: 'planks' },
    cobble:      { color: '#8A8A8A', style: 'cobble' },
    sand:        { color: '#E3D08F' },
    snow:        { color: '#F4F8FF' },
    ice:         { color: '#9FD8F5', style: 'glass' },
    marble:      { color: '#E8E4DC', style: 'marble' },
    gold:        { color: '#F2B90F', style: 'metal' },
    crystal:     { color: '#40E0FF', style: 'crystal' },
    lava:        { color: '#FF5A00', style: 'lava' },
    jelly:       { color: '#FF5FA8', style: 'jelly' },
    green:       { color: '#2E9E3A' },
    yellow:      { color: '#F7E12E' },
    pink:        { color: '#FF8FC0' },
    cyan:        { color: '#1FC7C7' },
    white:       { color: '#FFFFFF' }
};

const DEFINITIONS = [
    { name: 'grass', tiles: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' } },
    { name: 'dirt', tiles: 'dirt' },
    { name: 'stone', tiles: 'stone' },
    { name: 'wood', tiles: 'wood' },
    { name: 'leaves', tiles: 'leaves' },
    { name: 'brick', tiles: 'brick' },
    { name: 'glass', tiles: 'glass', layer: 'glass' },
    { name: 'stone_dark', tiles: 'stone_dark' },
    { name: 'stone_black', tiles: 'stone_black' },
    { name: 'red', tiles: 'red' },
    { name: 'blue', tiles: 'blue' },
    { name: 'orange', tiles: 'orange' },
    { name: 'purple', tiles: 'purple' },
    { name: 'glowstone', tiles: 'glowstone', layer: 'glow', light: 0xFFFF00 },
    { name: 'planks', tiles: 'planks' },
    { name: 'cobble', tiles: 'cobble' },
    { name: 'sand', tiles: 'sand' },
    { name: 'snow', tiles: 'snow' },
    { name: 'ice', tiles: 'ice', slippery: true },
    { name: 'marble', tiles: 'marble' },
    { name: 'gold', tiles: 'gold' },
    { name: 'crystal', tiles: 'crystal', layer: 'glow', light: 0x40E0FF },
    { name: 'lava', tiles: 'lava', layer: 'glow', light: 0xFF6A00, burns: true },
    { name: 'jelly', tiles: 'jelly', layer: 'glass', bouncy: true },
    { name: 'green', tiles: 'green' },
    { name: 'yellow', tiles: 'yellow' },
    { name: 'pink', tiles: 'pink' },
    { name: 'cyan', tiles: 'cyan' },
    { name: 'white', tiles: 'white' }
];

export const AIR = 0;
export const LAYERS = ['opaque', 'glass', 'glow'];

// Block ids are only used in memory. Saves store names, so the order may change.
export const BLOCKS = [null];
export const ID = { air: AIR };

for (const def of DEFINITIONS) {
    const t = def.tiles;
    const top = t.top || t, side = t.side || t, bottom = t.bottom || t;
    const label = def.name.replace('_', ' ');
    ID[def.name] = BLOCKS.length;
    BLOCKS.push({
        id: BLOCKS.length,
        name: def.name,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        layer: def.layer || 'opaque',
        faces: [side, side, top, bottom, side, side],   // +x -x +y -y +z -z
        color: TILES[top].color,
        light: def.light || 0,
        slippery: !!def.slippery,
        bouncy: !!def.bouncy,
        burns: !!def.burns
    });
}

export const PLACEABLE = BLOCKS.slice(1);

export function blockName(id) { return id === AIR ? 'air' : BLOCKS[id].name; }
export function isKnownBlock(name) { return Object.prototype.hasOwnProperty.call(ID, name); }
