// Furniture: small models made of boxes. To add one: add an entry to FURNITURE.
//
// A box is [x0, y0, z0, x1, y1, z1, color, tile, layer] in sixteenths of a block.
// The back is at z 0 and the front at z 16; it turns to face you when you place it.
//
// turns: false for things that look the same from every side.
// on: where it goes. 'floor' (default, anywhere), 'top' (needs a flat top under it),
//     'wall', 'ceiling' or 'window' (a wall, or in the middle of the room).
// walls: what you bump into and point at; otherwise one box around everything.
// solid: false for things you can walk through.
// upper: the boxes of a second block on top. far: of a second block further away.
// off: how it looks when switched off. use: what a right click does.
// joins: 'row' or 'table', the model depends on the same thing next to it.
const WOOD = 'timber', CLOTH = 'cloth', PLAIN = 'plain', WARM = 'glow_warm';
const OAK = 0xC08A4E, DARK = 0x7A4E34, PINE = 0xE0B980, WHITE = 0xF7F4EE, STEEL = 0xC6CCD4, BLACK = 0x2A2A32, GOLD = 0xE8B93A, GREEN = 0x4FA04A, LEAF = 0x6DBB4A;
export const wood = (color, ...boxes) => boxes.map(b => [...b, color, WOOD]);
export const cloth = (color, ...boxes) => boxes.map(b => [...b, color, CLOTH]);
export const plain = (color, ...boxes) => boxes.map(b => [...b, color, PLAIN]);
export const shining = (tile, ...boxes) => boxes.map(b => [...b, 0xFFFFFF, tile, 'glow']);
const legs = (color, x0, z0, x1, z1, height, thick = 2) => wood(color,
    [x0, 0, z0, x0 + thick, height, z0 + thick], [x1 - thick, 0, z0, x1, height, z0 + thick],
    [x0, 0, z1 - thick, x0 + thick, height, z1], [x1 - thick, 0, z1 - thick, x1, height, z1]);

const chair = (color, seat) => ({
    label: `${color === WHITE ? 'White' : color === DARK ? 'Dark' : 'Oak'} chair`, tab: 'sit', use: 'sit', seat: 10,
    boxes: [...legs(color, 2, 2, 14, 14, 8), ...wood(color, [2, 8, 2, 14, 9.5, 14], [2, 9.5, 2, 4, 17, 4], [12, 9.5, 2, 14, 17, 4], [4, 14, 2.5, 12, 16.5, 3.5], [4, 10.8, 2.5, 12, 12.6, 3.5]), ...cloth(seat, [3, 9.5, 4, 13, 10.5, 13.5])],
    walls: [[2, 0, 2, 14, 10, 14], [2, 10, 2, 14, 16, 4]]
});
const armchair = (name, color, light) => ({
    label: `${name} armchair`, tab: 'sit', use: 'sit', seat: 9,
    boxes: [...legs(DARK, 1, 1, 15, 15, 2), ...cloth(color, [1, 2, 1, 15, 7, 15], [1, 7, 1, 4, 12, 15], [12, 7, 1, 15, 12, 15], [1, 7, 0.5, 15, 16, 4.5]), ...cloth(light, [4, 7, 4.5, 12, 9.5, 15.2], [4, 10, 4.5, 12, 15, 6])],
    walls: [[1, 0, 0.5, 15, 9, 15], [1, 9, 0.5, 15, 16, 4.5]]
});
// Sofas side by side become one long sofa.
const sofa = (name, color, light) => ({
    label: `${name} sofa`, tab: 'sit', use: 'sit', seat: 9, joins: 'row',
    boxes: (left, right) => [
        ...legs(DARK, 0.5, 1, 15.5, 15, 2), ...cloth(color, [0, 2, 1, 16, 7, 15], [0, 7, 0.5, 16, 16, 4.5]),
        ...(left ? [] : cloth(color, [0, 7, 1, 3, 12, 15])), ...(right ? [] : cloth(color, [13, 7, 1, 16, 12, 15])),
        ...cloth(light, [left ? 0.4 : 3, 7, 4.5, right ? 15.6 : 13, 9.5, 15.2], [left ? 0.8 : 3.4, 9.8, 4.5, right ? 15.2 : 12.6, 15, 6])
    ],
    walls: [[0, 0, 0.5, 16, 9, 15], [0, 9, 0.5, 16, 16, 4.5]]
});
const table = (name, color) => ({
    label: `${name} table`, tab: 'sit', turns: false, joins: 'table',
    // Tables side by side share their legs. n, e, s, w: is there another one?
    boxes: (n, e, s, w) => [
        ...wood(color, [0, 14, 0, 16, 16, 16]),
        ...wood(color, ...[[!n && !w, 1, 1], [!n && !e, 13, 1], [!s && !w, 1, 13], [!s && !e, 13, 13]].filter(l => l[0]).map(([, x, z]) => [x, 0, z, x + 2, 14, z + 2])),
        ...wood(color, ...[[!n, 1, 12, 1.5, 15, 14, 2.5], [!s, 1, 12, 13.5, 15, 14, 14.5], [!w, 1.5, 12, 1, 2.5, 14, 15], [!e, 13.5, 12, 1, 14.5, 14, 15]].filter(l => l[0]).map(l => l.slice(1)))
    ]
});
const bed = (name, color, light) => ({
    label: `${name} bed`, tab: 'sleep', use: 'sleep',
    boxes: [...wood(OAK, [0, 2, 0, 16, 6, 16], [0, 0, 14, 2, 2, 16], [14, 0, 14, 16, 2, 16], [0, 2, 15, 16, 11, 16]), ...cloth(WHITE, [1, 6, 0, 15, 9, 15]), ...cloth(color, [0.4, 6.5, 0, 15.6, 9.8, 15])],
    far: [...wood(OAK, [0, 2, 0, 16, 6, 16], [0, 0, 0, 2, 2, 2], [14, 0, 0, 16, 2, 2], [0, 2, 0, 16, 16, 1.5]), ...cloth(WHITE, [1, 6, 1.5, 15, 9, 16]), ...cloth(0xFFFFFF, [2.5, 9, 2.5, 13.5, 11.5, 8]), ...cloth(color, [0.4, 6.5, 10.5, 15.6, 9.8, 16]), ...cloth(light, [0.3, 6.5, 8.5, 15.7, 10, 10.5])],
    walls: [[0, 0, 0, 16, 9.5, 16]]
});
const rug = (name, color) => ({
    label: `${name} rug`, tab: 'decor', turns: false, on: 'top', solid: false, sound: 'grass',
    boxes: [[0, 0, 0, 16, 0.7, 16, color, 'rug']]
});
const painting = (name, tile) => ({
    label: `Painting: ${name}`, tab: 'decor', on: 'wall', solid: false,
    boxes: [...wood(0x8A5A2E, [1, 2, 0, 15, 14, 0.9]), [2, 3, 0, 14, 13, 1.2, 0xFFFFFF, tile]]
});
const curtains = (name, color) => ({
    label: `${name} curtains`, tab: 'decor', on: 'window', solid: false, use: 'switch', sound: 'grass',
    boxes: [...wood(DARK, [0, 15, 0.6, 16, 16, 1.6]), ...cloth(color, [0, 0, 0.4, 4.5, 15, 2], [11.5, 0, 0.4, 16, 15, 2]), ...plain(GOLD, [0, 6, 0.3, 4.6, 7, 2.2], [11.4, 6, 0.3, 16, 7, 2.2])],
    off: [...wood(DARK, [0, 15, 0.6, 16, 16, 1.6]), ...cloth(color, [0, 0, 0.4, 4, 15, 2], [4, 0, 0.8, 8, 15, 1.6], [8, 0, 0.4, 12, 15, 2], [12, 0, 0.8, 16, 15, 1.6])]
});

const cabinet = (color, knob, top, rows) => {       // a chest with rows of drawers
    const height = (top - 1) / rows;
    return Array.from({ length: rows }, (_, i) => [
        ...wood(color, [1, 1 + i * height, 13, 15, 0.4 + (i + 1) * height, 13.8]),
        ...plain(knob, [7, 0.2 + (i + 0.5) * height, 13.8, 9, 1.4 + (i + 0.5) * height, 14.6])
    ]).flat();
};
const COUNTER = [...plain(WHITE, [0, 0, 0, 16, 14, 13]), ...plain(0xDDE6EA, [0.6, 1, 13, 7.7, 13, 13.7], [8.3, 1, 13, 15.4, 13, 13.7]), ...plain(STEEL, [6, 9, 13.7, 7, 12, 14.4], [9, 9, 13.7, 10, 12, 14.4])];
const TAP = plain(STEEL, [7.4, 16, 1.4, 8.6, 20, 2.6], [7.4, 19, 2.6, 8.6, 20, 6], [7.4, 18.2, 5, 8.6, 19, 6]);
const STONE = 0x6C737C, WATER = 0x6FBDF0;
const STOVE = [...plain(WHITE, [0, 0, 0, 16, 15, 14]), ...plain(BLACK, [0, 15, 0, 16, 16, 14.2]), ...plain(STEEL, [2, 12, 14, 14, 12.8, 15]), ...plain(0xD8413A, [2, 13.4, 14, 3.4, 14.6, 14.8], [5.4, 13.4, 14, 6.8, 14.6, 14.8], [9.2, 13.4, 14, 10.6, 14.6, 14.8], [12.6, 13.4, 14, 14, 14.6, 14.8]), ...plain(STEEL, [0, 16, 0, 16, 19, 1])];
const HOBS = [[2, 16, 2, 7, 16.4, 7], [9, 16, 2, 14, 16.4, 7], [2, 16, 8.5, 7, 16.4, 13.5], [9, 16, 8.5, 14, 16.4, 13.5]];
const TV = [...plain(BLACK, [4, 0, 5, 12, 1, 11], [7, 1, 7, 9, 3, 9], [0, 3, 6.8, 16, 14, 8.6])];
const FIREPLACE = [
    ...[[0, 0, 0, 3.5, 14, 14], [12.5, 0, 0, 16, 14, 14], [3.5, 11, 0, 12.5, 14, 14], [3.5, 0, 0, 12.5, 1, 14]].map(b => [...b, 0xFFFFFF, 'stone_bricks']),
    ...plain(0x1E1A1A, [3.5, 1, 0, 12.5, 11, 2]), ...wood(DARK, [0, 14, 0, 16, 16, 15.5]), ...wood(0x6B4A30, [4.5, 1, 6, 11.5, 3, 8], [4.5, 1, 9.5, 11.5, 3, 11.5], [6, 3, 7.5, 10, 4.6, 10])
];
const STEMS = [[7.4, 5, 7.4, 8, 12, 8], [5, 6, 8, 5.6, 11, 8.6], [10, 6, 6.6, 10.6, 11.6, 7.2], [8.4, 6, 9.4, 9, 10.6, 10]];
const POT = [...plain(0xB5603C, [5, 0, 5, 11, 5, 11], [4.4, 4, 4.4, 11.6, 5.6, 11.6]), ...plain(0x4A3324, [5.2, 5.6, 5.2, 10.8, 5.8, 10.8])];

export const FURNITURE = {
    // --- To sit, eat and work ---
    chair: chair(OAK, 0xC43A3A),
    chair_dark: chair(DARK, 0xE8DCC0),
    chair_white: chair(WHITE, 0x4F86C6),
    stool: { label: 'Stool', tab: 'sit', turns: false, use: 'sit', seat: 10, boxes: [...legs(OAK, 4, 4, 12, 12, 9, 1.6), ...wood(OAK, [3, 8, 3, 13, 9.4, 13]), ...cloth(0xF2B90F, [3.5, 9.4, 3.5, 12.5, 10.6, 12.5])] },
    armchair_green: armchair('Green', 0x3F7D4A, 0x5FA56A),
    armchair_brown: armchair('Brown', 0x7A4A30, 0x9C6644),
    sofa_red: sofa('Red', 0xB8323A, 0xD9545A),
    sofa_blue: sofa('Blue', 0x2F5FA8, 0x5685CC),
    sofa_grey: sofa('Grey', 0x7C828C, 0xA2A8B2),
    table_oak: table('Oak', OAK),
    table_dark: table('Dark', DARK),
    table_white: table('White', WHITE),
    coffee_table: { label: 'Coffee table', tab: 'sit', boxes: [...legs(DARK, 1, 2, 15, 14, 6), ...wood(DARK, [0, 6, 1, 16, 7.4, 15], [1.5, 2, 2.5, 14.5, 2.8, 13.5]), ...plain(0xD8413A, [3, 7.4, 4, 7, 8, 9.5]), ...plain(WHITE, [10.5, 7.4, 7, 12.5, 9.2, 9])], walls: [[0, 0, 1, 16, 7.4, 15]] },
    desk: { label: 'Desk', tab: 'sit', boxes: [...wood(OAK, [0, 14.4, 0, 16, 16, 16], [0, 0, 1, 1.5, 14.4, 15], [9.5, 2, 1, 15.5, 14.4, 14.4], [1.5, 6, 1, 9.5, 14.4, 2]), ...wood(PINE, [10, 10.6, 14.4, 15, 14, 15], [10, 6.6, 14.4, 15, 10, 15], [10, 2.6, 14.4, 15, 6, 15]), ...plain(GOLD, [12, 12, 15, 13, 12.8, 15.5], [12, 8, 15, 13, 8.8, 15.5], [12, 4, 15, 13, 4.8, 15.5])] },

    // --- To sleep and to keep things ---
    bed_red: bed('Red', 0xC43A3A, 0xF2D9D0),
    bed_blue: bed('Blue', 0x3468B8, 0xD6E4F7),
    bed_pink: bed('Pink', 0xEF8FB5, 0xFDE3EE),
    bed_green: bed('Green', 0x4B9B5A, 0xE2F2D6),
    nightstand: { label: 'Nightstand', tab: 'sleep', boxes: [...legs(OAK, 2, 1, 14, 14, 3), ...wood(OAK, [2, 3, 1, 14, 15, 13.4], [1.4, 15, 0.5, 14.6, 16, 14.4]), ...wood(PINE, [3, 9.6, 13.4, 13, 14.2, 14], [3, 4, 13.4, 13, 8.8, 14]), ...plain(GOLD, [7.4, 11.4, 14, 8.6, 12.4, 14.7], [7.4, 6, 14, 8.6, 7, 14.7])] },
    dresser: { label: 'Dresser', tab: 'sleep', boxes: [...wood(OAK, [0.5, 0, 0, 15.5, 15, 13], [0, 15, 0, 16, 16, 14.4]), ...cabinet(PINE, GOLD, 15, 3)] },
    wardrobe: {
        label: 'Wardrobe', tab: 'sleep',
        boxes: [...wood(DARK, [0, 0, 0, 16, 16, 12.6]), ...wood(0x9A6848, [0.7, 1, 12.6, 7.7, 16, 13.4], [8.3, 1, 12.6, 15.3, 16, 13.4]), ...plain(GOLD, [6, 12, 13.4, 7, 15.5, 14.2], [9, 12, 13.4, 10, 15.5, 14.2])],
        upper: [...wood(DARK, [0, 0, 0, 16, 14.4, 12.6], [0, 14.4, 0, 16, 16, 14]), ...wood(0x9A6848, [0.7, 0, 12.6, 7.7, 13.6, 13.4], [8.3, 0, 12.6, 15.3, 13.6, 13.4])]
    },
    bookcase: {
        label: 'Tall bookcase', tab: 'sleep',
        boxes: [...wood(OAK, [0, 0, 0, 1, 16, 9], [15, 0, 0, 16, 16, 9], [1, 0, 0, 15, 1, 9], [1, 7.6, 0, 15, 8.6, 9], [1, 1, 0, 15, 16, 1]),
            ...plain(0xC0392B, [1.5, 1, 1, 3.5, 6.6, 7]), ...plain(0x2E6DB4, [3.7, 1, 1, 5.5, 6, 7]), ...plain(0x2E9E3A, [5.7, 1, 1, 8, 7, 7]), ...plain(GOLD, [8.2, 1, 1, 9.8, 5.8, 7]), ...plain(0x7D3FA8, [12, 1, 1, 14.5, 6.4, 7]),
            ...plain(0xE07B39, [2, 8.6, 1, 4.4, 14.6, 7]), ...plain(0x2E6DB4, [4.6, 8.6, 1, 6.2, 13.8, 7]), ...plain(0xF4E6C8, [9, 8.6, 2, 12.6, 11.6, 6])],
        upper: [...wood(OAK, [0, 0, 0, 1, 16, 9], [15, 0, 0, 16, 16, 9], [1, 0, 0, 15, 1, 9], [1, 7.6, 0, 15, 8.6, 9], [0, 15, 0, 16, 16, 9.6], [1, 1, 0, 15, 15, 1]),
            ...plain(0x2E9E3A, [1.5, 1, 1, 3.4, 6.4, 7]), ...plain(0xC0392B, [3.6, 1, 1, 6, 7, 7]), ...plain(0xF2A33A, [6.2, 1, 1, 7.8, 5.6, 7]), ...plain(0x2E6DB4, [11, 1, 1, 13, 6.6, 7]),
            ...plain(0x7D3FA8, [7, 8.6, 1, 9.4, 14, 7]), ...plain(0xC0392B, [9.6, 8.6, 1, 11.2, 13.4, 7]), ...plain(0x1FA5A5, [11.4, 8.6, 1, 14, 14.4, 7])]
    },
    wall_shelf: { label: 'Wall shelf', tab: 'sleep', on: 'wall', solid: false, boxes: [...wood(OAK, [0, 7, 0, 16, 8.2, 6], [2, 5, 0, 3, 7, 4], [13, 5, 0, 14, 7, 4]), ...plain(0xC0392B, [1.5, 8.2, 1, 3, 13, 5]), ...plain(0x2E6DB4, [3.2, 8.2, 1, 4.8, 12.4, 5]), ...plain(0xF2A33A, [5, 8.2, 1, 6.2, 13.4, 5]), ...plain(0xB5603C, [10, 8.2, 1.5, 13, 10.6, 4.5]), ...plain(LEAF, [9.4, 10.6, 1, 13.6, 13, 5])] },

    // --- Kitchen and bathroom ---
    counter: { label: 'Kitchen counter', tab: 'kitchen', boxes: [...COUNTER, ...plain(STONE, [0, 14, 0, 16, 16, 15])] },
    sink: {
        label: 'Kitchen sink', tab: 'kitchen', use: 'water',
        boxes: [...plain(WHITE, [0, 0, 0, 16, 11, 13], [0, 11, 12, 16, 14, 13]), ...COUNTER.slice(1), ...plain(STONE, [0, 14, 0, 16, 16, 3], [0, 14, 12, 16, 16, 15], [0, 14, 3, 2.5, 16, 12], [13.5, 14, 3, 16, 16, 12]), ...plain(STEEL, [0, 11, 0, 2.5, 14, 12], [13.5, 11, 0, 16, 14, 12], [2.5, 11, 0, 13.5, 14, 3], [2.5, 11, 3, 13.5, 11.4, 12]), ...plain(WATER, [2.5, 11.4, 3, 13.5, 12.6, 12]), ...TAP],
        walls: [[0, 0, 0, 16, 16, 15]]
    },
    stove: {
        label: 'Stove', tab: 'kitchen', use: 'switch', light: 0xFF9040, shine: 0.35, startsOff: true,
        boxes: [...STOVE, ...shining('glow_hot', ...HOBS.slice(0, 3)), ...plain(0x55555E, HOBS[3]), ...shining(WARM, [3, 3, 14, 13, 10, 14.4])],
        off: [...STOVE, ...plain(0x55555E, ...HOBS), ...plain(0x3A3A44, [3, 3, 14, 13, 10, 14.4])],
        walls: [[0, 0, 0, 16, 16, 15]]
    },
    fridge: {
        label: 'Fridge', tab: 'kitchen', sound: 'metal',
        boxes: [...plain(0xEEF3F6, [0.5, 0, 0, 15.5, 16, 13], [0.5, 1, 13.3, 15.5, 15.6, 14.6]), ...plain(0x8D949E, [0.8, 1, 13, 15.2, 16, 13.3]), ...plain(STEEL, [12.6, 8, 14.6, 13.6, 14.6, 15.6])],
        upper: [...plain(0xEEF3F6, [0.5, 0, 0, 15.5, 14, 13], [0.5, 0, 13.3, 15.5, 14, 14.6]), ...plain(0x8D949E, [0.8, 0, 13, 15.2, 13.8, 13.3]), ...plain(STEEL, [12.6, 1, 14.6, 13.6, 7.6, 15.6]), ...plain(0xE8413A, [3, 8, 14.6, 4.6, 9.6, 14.9]), ...plain(GOLD, [6, 6, 14.6, 9, 9, 14.8])]
    },
    kitchen_cabinet: { label: 'Kitchen cabinet', tab: 'kitchen', on: 'wall', boxes: [...plain(WHITE, [0, 1, 0, 16, 16, 7]), ...plain(0xDDE6EA, [0.6, 1.6, 7, 7.7, 15.4, 7.7], [8.3, 1.6, 7, 15.4, 15.4, 7.7]), ...plain(STEEL, [6, 3, 7.7, 7, 6, 8.4], [9, 3, 7.7, 10, 6, 8.4])] },
    washer: { label: 'Washing machine', tab: 'kitchen', sound: 'metal', boxes: [...plain(0xF4F6F8, [0.5, 0, 0, 15.5, 16, 14]), ...plain(STEEL, [3.4, 2.4, 14, 12.6, 11.6, 14.6]), ...plain(0x3E6A96, [4.8, 3.8, 14.6, 11.2, 10.2, 15]), ...plain(0xBFE0F5, [5.6, 7.6, 15, 7.6, 9.4, 15.1]), ...plain(0x3E4650, [1.4, 13, 14, 6, 15, 14.3]), ...plain(0xF2B90F, [12.4, 13, 14, 14.2, 14.8, 14.6])] },
    toilet: {
        label: 'Toilet', tab: 'kitchen', use: 'flush', sound: 'glass',
        boxes: plain(0xFBFCFD, [5, 0, 4, 11, 4, 12], [3.6, 4, 3.6, 12.4, 8, 14.4], [3, 8, 3, 13, 9.2, 15], [2.6, 7, 0, 13.4, 15, 3.4], [2.2, 15, 0, 13.8, 16, 4]).concat(plain(0xE6EBF0, [4, 9.2, 4.4, 12, 9.8, 14]), plain(STEEL, [7, 16, 1.2, 9, 16.5, 3]))
    },
    washbasin: { label: 'Washbasin', tab: 'kitchen', use: 'water', sound: 'glass', boxes: [...plain(0xFBFCFD, [6, 0, 2, 10, 10, 6], [2, 10, 0, 14, 12, 11], [2, 12, 0, 14, 14.4, 3], [2, 12, 9.6, 14, 14.4, 11], [2, 12, 3, 3.4, 14.4, 9.6], [12.6, 12, 3, 14, 14.4, 9.6]), ...plain(WATER, [3.4, 12, 3, 12.6, 13, 9.6]), ...plain(STEEL, [7.4, 14.4, 1, 8.6, 17, 2], [7.4, 16.2, 2, 8.6, 17, 5])] },
    bathtub: {
        label: 'Bathtub', tab: 'kitchen', use: 'water', sound: 'glass',
        boxes: [...plain(0xFBFCFD, [1, 2, 0, 15, 4, 15], [0, 4, 0, 2, 10, 16], [14, 4, 0, 16, 10, 16], [2, 4, 14, 14, 10, 16]), ...plain(GOLD, [1, 0, 12, 3, 2, 14], [13, 0, 12, 15, 2, 14]), ...plain(WATER, [2, 4, 0, 14, 8, 14]), ...plain(0xFFFFFF, [3, 8, 3, 7, 8.9, 7], [8, 8, 7, 12, 9.1, 11], [4, 8, 9, 7, 8.7, 12])],
        far: [...plain(0xFBFCFD, [1, 2, 1, 15, 4, 16], [0, 4, 0, 2, 10, 16], [14, 4, 0, 16, 10, 16], [2, 4, 0, 14, 10, 2]), ...plain(GOLD, [1, 0, 2, 3, 2, 4], [13, 0, 2, 15, 2, 4]), ...plain(WATER, [2, 4, 2, 14, 8, 16]), ...plain(0xFFFFFF, [3, 8, 8, 8, 9, 13], [9, 8, 4, 12, 8.8, 8]), ...plain(STEEL, [7.4, 10, 0.4, 8.6, 14, 1.4], [7.4, 13, 1.4, 8.6, 14, 5])],
        walls: [[0, 0, 0, 16, 9, 16]]
    },
    fruit_bowl: { label: 'Fruit bowl', tab: 'kitchen', turns: false, on: 'top', solid: false, boxes: [...wood(OAK, [5, 0, 5, 11, 1, 11], [3.4, 1, 3.4, 12.6, 2.6, 12.6]), ...plain(0xE8302E, [4.4, 2.6, 4.6, 7.4, 5.4, 7.6]), ...plain(0x6DBB3A, [8.2, 2.6, 4.6, 11, 5.2, 7.4]), ...plain(0xFF9A2A, [5, 2.6, 8.4, 7.8, 5.2, 11.2]), ...plain(0xFFD93B, [8, 4, 8, 9.6, 5.4, 12], [9.8, 3.4, 7.8, 11.2, 4.8, 11.6])] },
    dinner: { label: 'Dinner plate', tab: 'kitchen', on: 'top', solid: false, boxes: [...plain(0xFBFCFD, [3, 0, 5, 11, 0.7, 13]), ...plain(0x9C5A34, [4.4, 0.7, 6.4, 8, 2, 9.6]), ...plain(0x4FA34A, [8.2, 0.7, 6.4, 9.8, 1.8, 8]), ...plain(0xFFD23F, [5, 0.7, 10, 9.4, 1.5, 11.8]), ...plain(STEEL, [1.4, 0, 6, 2, 0.4, 12], [12, 0, 6, 12.6, 0.4, 12]), ...plain(0x8FD0F2, [12, 0, 2, 14, 3.4, 4])] },

    // --- Light, sound and decoration ---
    tv: { label: 'TV', tab: 'decor', on: 'top', use: 'switch', startsOff: true, light: 0x8FB8FF, shine: 0.35, sound: 'glass', boxes: [...TV, ...shining('screen_tv', [0.8, 3.8, 8.6, 15.2, 13.2, 8.9])], off: [...TV, ...plain(0x15151C, [0.8, 3.8, 8.6, 15.2, 13.2, 8.9]), ...plain(0xE8413A, [14, 3.1, 8.6, 14.6, 3.6, 9])] },
    computer: { label: 'Computer', tab: 'decor', on: 'top', use: 'switch', startsOff: true, sound: 'glass', boxes: [...plain(0x8D949E, [2, 0, 4, 14, 0.8, 13]), ...plain(0x33363E, [3, 0.8, 5.6, 13, 1, 10]), ...plain(0x8D949E, [2, 0.8, 3, 14, 9.6, 4]), ...shining('screen_pc', [2.6, 1.6, 4, 13.4, 9, 4.2])], off: [...plain(0x8D949E, [2, 0, 4, 14, 0.8, 13]), ...plain(0x33363E, [3, 0.8, 5.6, 13, 1, 10]), ...plain(0x8D949E, [2, 0.8, 3, 14, 9.6, 4]), ...plain(0x15151C, [2.6, 1.6, 4, 13.4, 9, 4.2])] },
    radio: { label: 'Radio', tab: 'decor', on: 'top', solid: false, use: 'radio', boxes: [...plain(0xC0392B, [2, 0, 6, 14, 7, 10]), ...plain(0xF4E6C8, [3, 1, 10, 7, 6, 10.3], [9, 4, 10, 13, 6, 10.3]), ...plain(0x3A2A24, [4, 2, 10.3, 6, 5, 10.5]), ...plain(GOLD, [9, 1.4, 10, 10.6, 3, 10.7], [11.4, 1.4, 10, 13, 3, 10.7]), ...plain(STEEL, [12, 7, 7.6, 12.5, 14, 8.1])] },
    piano: {
        label: 'Piano', tab: 'decor', use: 'piano',
        boxes: [...wood(0x4A2C22, [0, 0, 0, 16, 15, 8], [0, 15, 0, 16, 16, 9], [0, 0, 8, 1.4, 9.4, 15], [14.6, 0, 8, 16, 9.4, 15], [0, 7.4, 8, 16, 9, 15]), [0.8, 9, 9, 15.2, 9.9, 14.6, 0xFFFFFF, 'keys'], ...plain(WHITE, [5, 10.6, 8, 11, 14.4, 8.5]), ...plain(GOLD, [7, 0.6, 8, 7.8, 1.2, 10], [8.4, 0.6, 8, 9.2, 1.2, 10])],
        walls: [[0, 0, 0, 16, 16, 9], [0, 0, 9, 16, 9.6, 15]]
    },
    fireplace: { label: 'Fireplace', tab: 'decor', use: 'switch', light: 0xFF8030, sound: 'stone', boxes: [...FIREPLACE, ...shining('fire', [5, 3, 5.6, 11, 9.4, 6.2], [4.6, 3, 8.4, 11.4, 8, 9]), ...shining('glow_hot', [5, 1, 4, 11, 1.8, 13])], off: FIREPLACE },
    floor_lamp: {
        label: 'Floor lamp', tab: 'decor', turns: false, solid: false, use: 'switch', light: 0xFFD9A0, sound: 'metal',
        boxes: plain(BLACK, [4.6, 0, 4.6, 11.4, 1, 11.4], [7.4, 1, 7.4, 8.6, 16, 8.6]),
        upper: [...plain(BLACK, [7.4, 0, 7.4, 8.6, 5, 8.6]), ...shining(WARM, [3.6, 4, 3.6, 12.4, 12, 12.4])],
        upperOff: [...plain(BLACK, [7.4, 0, 7.4, 8.6, 5, 8.6]), ...cloth(0xE8DCC0, [3.6, 4, 3.6, 12.4, 12, 12.4])]
    },
    table_lamp: { label: 'Table lamp', tab: 'decor', turns: false, on: 'top', solid: false, use: 'switch', light: 0xFFD9A0, sound: 'metal', boxes: [...plain(0x2E6DB4, [5.6, 0, 5.6, 10.4, 1, 10.4], [6.6, 1, 6.6, 9.4, 5, 9.4]), ...shining(WARM, [4, 5, 4, 12, 11, 12])], off: [...plain(0x2E6DB4, [5.6, 0, 5.6, 10.4, 1, 10.4], [6.6, 1, 6.6, 9.4, 5, 9.4]), ...cloth(0xE8DCC0, [4, 5, 4, 12, 11, 12])] },
    ceiling_lamp: {
        label: 'Ceiling lamp', tab: 'decor', turns: false, on: 'ceiling', solid: false, use: 'switch', light: 0xFFE2B0, sound: 'metal',
        boxes: [...plain(GOLD, [6.4, 15, 6.4, 9.6, 16, 9.6], [7.6, 8, 7.6, 8.4, 15, 8.4], [2, 7, 7.4, 14, 8, 8.6], [7.4, 7, 2, 8.6, 8, 14]), ...shining(WARM, [1.4, 8, 6.6, 4.2, 11, 9.4], [11.8, 8, 6.6, 14.6, 11, 9.4], [6.6, 8, 1.4, 9.4, 11, 4.2], [6.6, 8, 11.8, 9.4, 11, 14.6])],
        off: [...plain(GOLD, [6.4, 15, 6.4, 9.6, 16, 9.6], [7.6, 8, 7.6, 8.4, 15, 8.4], [2, 7, 7.4, 14, 8, 8.6], [7.4, 7, 2, 8.6, 8, 14]), ...plain(0xEDE6D4, [1.4, 8, 6.6, 4.2, 11, 9.4], [11.8, 8, 6.6, 14.6, 11, 9.4], [6.6, 8, 1.4, 9.4, 11, 4.2], [6.6, 8, 11.8, 9.4, 11, 14.6])]
    },
    candles: { label: 'Candles', tab: 'decor', turns: false, on: 'top', solid: false, use: 'switch', light: 0xFFB050, shine: 0.45, boxes: [...plain(GOLD, [3.4, 0, 5, 12.6, 0.8, 11]), ...plain(WHITE, [4.4, 0.8, 7, 6.2, 5, 8.8], [7.2, 0.8, 7.4, 9, 7, 9.2], [10, 0.8, 6.6, 11.8, 4, 8.4]), ...shining(WARM, [4.9, 5.2, 7.5, 5.7, 6.8, 8.3], [7.7, 7.2, 7.9, 8.5, 8.8, 8.7], [10.5, 4.2, 7.1, 11.3, 5.8, 7.9])], off: [...plain(GOLD, [3.4, 0, 5, 12.6, 0.8, 11]), ...plain(WHITE, [4.4, 0.8, 7, 6.2, 5, 8.8], [7.2, 0.8, 7.4, 9, 7, 9.2], [10, 0.8, 6.6, 11.8, 4, 8.4]), ...plain(BLACK, [5.2, 5, 7.8, 5.4, 5.8, 8], [8, 7, 8.2, 8.2, 7.8, 8.4], [10.8, 4, 7.4, 11, 4.8, 7.6])] },
    rug_red: rug('Red', 0xE0565A),
    rug_blue: rug('Blue', 0x5B8BD0),
    rug_green: rug('Green', 0x6DB070),
    rug_cream: rug('Cream', 0xF4E4C4),
    curtains_red: curtains('Red', 0xC23B44),
    curtains_blue: curtains('Blue', 0x4A7CC2),
    curtains_white: curtains('White', 0xF7F4EE),
    painting_sunset: painting('sunset', 'art_sunset'),
    painting_boat: painting('boat', 'art_boat'),
    painting_bunny: painting('bunny', 'art_bunny'),
    painting_flowers: painting('flowers', 'art_flowers'),
    mirror: { label: 'Mirror', tab: 'decor', on: 'wall', solid: false, sound: 'glass', boxes: [...plain(GOLD, [2, 1, 0, 14, 15, 0.9]), [3, 2, 0, 13, 14, 1.2, 0xFFFFFF, 'mirror']] },
    wall_clock: { label: 'Wall clock', tab: 'decor', on: 'wall', solid: false, use: 'clock', boxes: [...wood(DARK, [3, 3, 0, 13, 13, 1.4]), [4, 4, 0, 12, 12, 1.7, 0xFFFFFF, 'clock']] },
    plant_pot: { label: 'House plant', tab: 'decor', turns: false, solid: false, sound: 'leaf', boxes: [...POT, ...plain(GREEN, [7.4, 5.6, 7.4, 8.6, 11, 8.6], [3, 9, 6.6, 7.4, 10, 9.4], [8.6, 10, 6.6, 13.4, 11, 9.4]), ...plain(LEAF, [6.6, 11, 2.6, 9.4, 12, 7.6], [6.6, 8, 8.6, 9.4, 9, 13.4], [5.6, 12, 5.6, 10.4, 14, 10.4], [6.8, 14, 6.8, 9.2, 15.6, 9.2], [2.2, 8, 7, 3.4, 9, 9], [12.8, 9, 7, 14, 10, 9])] },
    flower_vase: { label: 'Vase of flowers', tab: 'decor', turns: false, on: 'top', solid: false, sound: 'glass', boxes: [...plain(0x3F86C6, [5.8, 0, 5.8, 10.2, 5, 10.2], [6.4, 5, 6.4, 9.6, 6.4, 9.6]), ...plain(GREEN, ...STEMS), ...plain(0xFF5A6E, [6.4, 11.6, 6.4, 9, 13.8, 9]), ...plain(0xFFD93B, [4, 10.4, 7, 6.4, 12.4, 9.4]), ...plain(0xC58BF0, [9.2, 11, 5.6, 11.6, 13, 8]), ...plain(0xFFFFFF, [7.6, 10, 8.8, 9.8, 12, 11])] },
    aquarium: { label: 'Aquarium', tab: 'decor', sound: 'glass', boxes: [...plain(BLACK, [0.5, 0, 3, 15.5, 1, 13], [0.5, 11.4, 3, 15.5, 12.4, 13]), ...plain(0xE8D39A, [1, 1, 3.5, 15, 2.4, 12.5]), ...plain(GREEN, [3, 2.4, 6, 3.8, 8, 6.8], [4.4, 2.4, 7.4, 5.2, 6, 8.2], [12, 2.4, 8, 12.8, 7, 8.8]), ...plain(0xFF8A2A, [6, 6, 7, 8.6, 7.8, 8], [8.6, 6.2, 7.3, 9.6, 7.6, 7.7]), ...plain(0xFFE12E, [9.6, 4, 9, 11.6, 5.4, 10], [9, 4.2, 9.3, 9.6, 5.2, 9.7]), ...plain(0x8A8F98, [6.6, 2.4, 8, 10, 3.8, 11]), [1, 1, 3.5, 15, 11.4, 12.5, 0x8FD0FF, 'glass_blue', 'glass']], walls: [[0.5, 0, 3, 15.5, 12.4, 13]] },
    teddy: { label: 'Teddy bear', tab: 'decor', on: 'top', solid: false, sound: 'grass', boxes: [...cloth(0xA8703C, [5, 0, 5.6, 11, 6, 10], [4.6, 6, 5, 11.4, 11.6, 10.4], [4, 10.6, 6.6, 6, 12.8, 8.6], [10, 10.6, 6.6, 12, 12.8, 8.6], [4.4, 0, 9.6, 7, 2.2, 13], [9, 0, 9.6, 11.6, 2.2, 13], [3.4, 2, 7, 5, 5.6, 9.6], [11, 2, 7, 12.6, 5.6, 9.6]), ...cloth(0xE8C79A, [6, 1, 10, 10, 5, 10.5], [6.4, 6.6, 10.4, 9.6, 9, 11.6], [4.8, 0.3, 13, 6.6, 1.9, 13.2], [9.4, 0.3, 13, 11.2, 1.9, 13.2]), ...plain(BLACK, [7.2, 8, 11.6, 8.8, 9, 11.9], [5.8, 9.2, 10.4, 6.6, 10.2, 10.7], [9.4, 9.2, 10.4, 10.2, 10.2, 10.7]), ...plain(0xD8323A, [6, 5.4, 9.6, 10, 6.4, 10.8])] }
};

// Pictures on a grid of 16 by 16. A painting shows the middle: columns 2 to 13, rows 3 to 12.
export const PICTURES = {
    art_sunset: [['#FF9E4F', [[0, 0, 16, 16]]], ['#FFC25A', [[0, 5, 16, 3]]], ['#FFF0A0', [[6, 5, 4, 3], [7, 4, 2, 1]]], ['#C0528A', [[0, 0, 16, 4]]], ['#E8743F', [[3, 4, 3, 1], [10, 4, 4, 1]]], ['#3E5FA8', [[0, 8, 16, 8]]], ['#FFD27A', [[7, 9, 2, 1], [6, 11, 4, 1]]], ['#27406F', [[0, 7, 4, 1], [2, 6, 2, 1], [11, 7, 5, 1]]]],
    art_boat: [['#8FD0F5', [[0, 0, 16, 16]]], ['#FFFFFF', [[3, 4, 3, 1], [7, 4, 1, 5], [8, 5, 1, 4], [9, 6, 1, 3], [10, 7, 1, 2]]], ['#E8413A', [[5, 5, 2, 4], [4, 7, 1, 2]]], ['#7A4E2D', [[4, 10, 8, 1], [5, 11, 6, 1]]], ['#2F6FC0', [[0, 12, 16, 4], [0, 11, 4, 1], [12, 11, 4, 1]]], ['#9CCBFF', [[3, 12, 2, 1], [9, 12, 3, 1]]]],
    art_bunny: [['#9ADBA0', [[0, 0, 16, 16]]], ['#FFFFFF', [[5, 3, 2, 4], [9, 3, 2, 4], [4, 7, 8, 5], [5, 12, 6, 2]]], ['#FFB3C0', [[5, 4, 1, 2], [10, 4, 1, 2], [7, 10, 2, 1]]], ['#1A1024', [[5, 8, 1, 2], [10, 8, 1, 2]]], ['#F2B90F', [[12, 3, 2, 2]]]],
    art_flowers: [['#F4E6C8', [[0, 0, 16, 16]]], ['#4FA34A', [[5, 6, 1, 5], [8, 5, 1, 6], [11, 7, 1, 4]]], ['#E8413A', [[4, 4, 3, 3]]], ['#F2B90F', [[7, 3, 3, 3], [5, 5, 1, 1]]], ['#7D5FD0', [[10, 5, 3, 3]]], ['#FFFFFF', [[8, 4, 1, 1], [11, 6, 1, 1]]], ['#3F86C6', [[5, 10, 7, 3]]]],
    screen_tv: [['#7FC7F5', [[0, 0, 16, 16]]], ['#FFE98A', [[11, 4, 3, 2]]], ['#FFFFFF', [[2, 4, 4, 1], [3, 3, 2, 1]]], ['#5DB04B', [[0, 9, 16, 7]]], ['#3A7D31', [[1, 7, 3, 3]]], ['#6B4A35', [[2, 10, 1, 1]]], ['#FFFFFF', [[8, 8, 4, 3], [8, 6, 1, 2], [10, 6, 1, 2]]], ['#1A1024', [[11, 8, 1, 1]]]],
    screen_pc: [['#1E3A6E', [[0, 0, 16, 16]]], ['#F4F8FF', [[3, 8, 7, 5]]], ['#F2B90F', [[3, 8, 7, 1]]], ['#9CCBFF', [[4, 10, 4, 1], [4, 12, 5, 1]]], ['#5DB04B', [[11, 8, 2, 2]]], ['#E8413A', [[11, 11, 2, 2]]]],
    clock: [['#FBFCFD', [[0, 0, 16, 16]]], ['#1A1024', [[7, 4, 2, 1], [7, 11, 2, 1], [4, 7, 1, 2], [11, 7, 1, 2], [7, 5, 1, 4], [8, 8, 3, 1]]], ['#E8413A', [[7, 8, 1, 1]]]],
    mirror: [['#CFE8F5', [[0, 0, 16, 16]]], ['#FFFFFF', [[4, 9, 1, 2], [5, 8, 1, 2], [6, 7, 1, 2], [7, 6, 1, 2], [8, 5, 1, 2], [9, 4, 1, 2], [9, 10, 1, 2], [10, 9, 1, 2], [11, 8, 1, 2]]], ['#A9CDE2', [[3, 12, 10, 2]]]],
    keys: [['#FBFCFD', [[0, 0, 16, 16]]], ['#B8BCC4', Array.from({ length: 8 }, (_, i) => [i * 2, 0, 0.25, 16])], ['#1A1A20', [1.5, 3.5, 7.5, 9.5, 11.5, 15.3].map(x => [x, 0, 1, 4.4])]],
    fire: [['#FF7A1A', [[0, 0, 16, 16]]], ['#FFB52E', [[4, 9, 8, 7], [6, 6, 2, 3], [10, 7, 2, 2]]], ['#FFF0A0', [[6, 11, 4, 4], [7, 9, 1, 2]]], ['#D93A0A', [[4, 5, 2, 3], [9, 5, 1, 3], [12, 6, 1, 4]]]]
};

const turnBox = (box, quarters) => {
    let [x0, y0, z0, x1, y1, z1] = box;
    for (let i = 0; i < quarters; i++) [x0, z0, x1, z1] = [1 - z1, x0, 1 - z0, x1];
    return [x0, y0, z0, x1, y1, z1, ...box.slice(6)];
};
const rgb = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
// Into parts of a block, with the paint as the seventh value.
export const finish = (boxes, quarters) => boxes.map(b => turnBox([...b.slice(0, 6).map(v => v / 16), ...(b.length > 6 ? [{ hex: b[6], color: rgb(b[6]), tile: b[7], layer: b[8] || null }] : [])], quarters));
function around(boxes) {
    const low = i => Math.min(...boxes.map(b => b[i])), high = i => Math.max(...boxes.map(b => b[i]));
    return [[low(0), low(1), low(2), high(3), Math.min(16, high(4)), high(5)]];
}

const SIDES = ['n', 'e', 's', 'w'];
const STEPS = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
export const TABS_OF = { sit: 10, sleep: 11, kitchen: 12, decor: 13 };

// Calls add() for every position and state of every piece. The plain name is the
// one in the inventory: facing north and switched on, unless it starts off.
export function addFurniture(add) {
    for (const [item, f] of Object.entries(FURNITURE)) {
        const pair = f.upper ? 'upper' : f.far ? 'far' : null;
        const off = f.off || f.upperOff;
        for (const on of off ? [!f.startsOff, !!f.startsOff] : [true]) {
            for (let dir = 0; dir < (f.turns === false ? 1 : 4); dir++) {
                for (const second of pair ? [false, true] : [false]) {
                    const first = on === !f.startsOff && !dir && !second;
                    const named = (isOn, half) => [item, half && 'b', isOn === !f.startsOff ? null : isOn ? 'on' : 'off', dir && SIDES[dir]].filter(Boolean).join('_');
                    const name = named(on, second);
                    const model = second ? (!on && f.upperOff) || f[pair] : (!on && f.off) || f.boxes;
                    // Rows and tables: one model for each combination of neighbours.
                    const shapes = f.joins === 'row' ? [0, 1, 2, 3].map(m => finish(model(!!(m & 1), !!(m & 2)), dir))
                        : f.joins === 'table' ? Array.from({ length: 16 }, (_, m) => finish(model(!!(m & 1), !!(m & 2), !!(m & 4), !!(m & 8)), 0)) : null;
                    const boxes = shapes ? shapes[0] : finish(model, dir);
                    const plainModel = f.joins ? model(false, false, false, false) : model;
                    const step = pair === 'upper' ? [0, 1, 0] : STEPS[dir];
                    const shines = on && f.light && (pair !== 'upper' || second);
                    add({
                        name, item, label: f.label, cat: first ? TABS_OF[f.tab] : -1, kind: 'furniture', furniture: f, dir, tiles: 'plain',
                        solid: f.solid !== false, boxes, shapes, joins: f.joins || null,
                        walls: finish(f.walls || around(plainModel), dir),
                        light: shines ? f.light : 0, shine: f.shine || 0.75, sound: f.sound || (f.label.match(/sofa|chair|bed/i) ? 'grass' : 'wood'), hex: plainModel[plainModel.length > 4 ? 4 : 0][6],
                        pair: pair ? { step: second ? step.map(v => -v) : step, name: named(on, !second), first: !second } : null,
                        swap: off ? named(!on, second) : null,
                        support: f.on === 'top' ? [0, -1, 0] : f.on === 'ceiling' ? [0, 1, 0] : f.on === 'wall' ? STEPS[dir] : null,
                        use: f.use || null, seat: f.seat ? f.seat / 16 : 0
                    });
                }
            }
        }
    }
}
