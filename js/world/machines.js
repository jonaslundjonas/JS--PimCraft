// Machines: rails, wagons, spring boards, elevators and turntables. This file has
// their models; how they move is in wagons.js, springs.js, elevator.js and turntable.js.
// Boxes are written as in furniture.js.
import { cloth, finish, plain, shining, wood } from './furniture.js';
import { CURVES, SIDES } from './rails.js';

const TIMBER = 0x7A5636, IRON = 0xB4BCC6, BLACK = 0x2A2A32, WHITE = 0xF7F4EE, RED = 0xD8323A, YELLOW = 0xF2C21A;
export const MACHINES_TAB = 14;

// --- Rails. North is z 0 ---
const STRAIGHT = [
    ...wood(TIMBER, [1, 0, 1, 15, 0.9, 3], [1, 0, 5, 15, 0.9, 7], [1, 0, 9, 15, 0.9, 11], [1, 0, 13, 15, 0.9, 15]),
    ...plain(IRON, [3, 0.9, 0, 4.4, 1.9, 16], [11.6, 0.9, 0, 13, 1.9, 16])
];
// From north to east, around the corner at x 16, z 0.
const arc = (radius, count, size, low, high) => Array.from({ length: count }, (_, i) => {
    const a = (i + 0.5) / count * Math.PI / 2, x = 16 - radius * Math.cos(a), z = radius * Math.sin(a);
    return [Math.max(0, x - size), low, Math.max(0, z - size), Math.min(16, x + size), high, Math.min(16, z + size)];
});
const CURVE = [
    ...wood(TIMBER, ...[0.14, 0.5, 0.86].flatMap(part => [3, 5.6, 8.2, 10.8, 13.4].map(r => {
        const a = part * Math.PI / 2, x = 16 - r * Math.cos(a), z = r * Math.sin(a);
        return [Math.max(0, x - 1.5), 0, Math.max(0, z - 1.5), Math.min(16, x + 1.5), 0.9, Math.min(16, z + 1.5)];
    }))),
    ...plain(IRON, ...arc(12.3, 13, 1, 0.9, 1.9), ...arc(3.7, 5, 0.9, 0.9, 1.9))
];
const STOP = [
    ...wood(TIMBER, [1, 0, 2, 15, 0.9, 4], [1, 0, 7, 15, 0.9, 9], [1, 0, 12, 15, 0.9, 14]), ...plain(IRON, [3, 0.9, 2, 4.4, 1.9, 16], [11.6, 0.9, 2, 13, 1.9, 16]),
    ...plain(BLACK, [3, 0.9, 1, 5, 9, 3], [11, 0.9, 1, 13, 9, 3]), ...plain(RED, [1, 6, 3, 4, 10, 5], [7, 6, 3, 10, 10, 5], [13, 6, 3, 15.4, 10, 5]), ...plain(WHITE, [4, 6, 3, 7, 10, 5], [10, 6, 3, 13, 10, 5])
];
export const WAGON = [
    ...plain(BLACK, [1.6, 1.9, 2.5, 3, 5.4, 6], [13, 1.9, 2.5, 14.4, 5.4, 6], [1.6, 1.9, 10, 3, 5.4, 13.5], [13, 1.9, 10, 14.4, 5.4, 13.5]),
    ...plain(0x565D68, [2.4, 4, 0.5, 13.6, 5.4, 15.5]),
    ...plain(0x6F7784, [2, 5.4, 0, 3, 12, 16], [13, 5.4, 0, 14, 12, 16], [3, 5.4, 0, 13, 12, 1], [3, 5.4, 15, 13, 12, 16]),
    ...plain(0x9AA3B0, [1.6, 12, -0.4, 3.2, 13, 16.4], [12.8, 12, -0.4, 14.4, 13, 16.4], [3.2, 12, -0.4, 12.8, 13, 1.2], [3.2, 12, 14.8, 12.8, 13, 16.4]),
    ...plain(YELLOW, [5, 8, -0.3, 11, 10, 0], [5, 8, 16, 11, 10, 16.3]), ...wood(0x8A6238, [3, 5.4, 1, 13, 6, 15])
];

// --- Spring boards. high: how many blocks up you go ---
export const SPRINGS = {
    spring_low: { label: 'Spring board', high: 8, color: 0x4FB04A },
    spring_mid: { label: 'Big spring board', high: 22, color: YELLOW },
    spring_high: { label: 'Sky spring board', high: 60, color: RED }
};
const coil = height => plain(IRON, ...Array.from({ length: 4 }, (_, i) => i % 2
    ? [5, 1 + i * height / 4, 5, 11, 1.7 + i * height / 4, 11] : [6, 1 + i * height / 4, 6, 10, 1.7 + i * height / 4, 10]));
const springModel = color => [...plain(BLACK, [1, 0, 1, 15, 1, 15]), ...coil(3), ...plain(color, [1, 4, 1, 15, 5.2, 15]), ...plain(WHITE, [6.6, 5.2, 5, 9.4, 5.5, 11], [5, 5.2, 5, 11, 5.5, 7.4])];

// --- Elevator ---
const PLATE = [...plain(0x8D96A3, [0, 0, 0, 16, 1.5, 16]), ...plain(YELLOW, [0, 1.5, 0, 16, 1.9, 1], [0, 1.5, 15, 16, 1.9, 16], [0, 1.5, 1, 1, 1.9, 15], [15, 1.5, 1, 16, 1.9, 15]), ...plain(0x6F7784, [2, 1.5, 2, 14, 1.8, 14])];
const BUTTON = [...plain(0x8D96A3, [5, 3, 0, 11, 13, 1]), ...plain(BLACK, [5.6, 3.6, 1, 10.4, 12.4, 1.2]), ...shining('glow_warm', [6.6, 9, 1.2, 9.4, 11.4, 2], [7.4, 11.4, 1.2, 8.6, 12, 1.8]), ...shining('glow_hot', [6.6, 4.6, 1.2, 9.4, 7, 2], [7.4, 4, 1.2, 8.6, 4.6, 1.8])];

// --- Turntables. size: how many blocks across; speed: radians per second ---
export const TABLES = { turntable_small: { label: 'Small turntable', size: 3 }, turntable: { label: 'Turntable', size: 5 }, turntable_large: { label: 'Large turntable', size: 9 } };
export const SPINS = [['', 0.4], ['_fast', 1.3], ['_off', 0]];
const TABLE_ICON = size => {
    const r = 3 + size * 0.55;          // steps that look round
    const disc = (radius, low, high, color) => plain(color, ...[[1, 0.42], [0.92, 0.7], [0.7, 0.92], [0.42, 1]].map(([a, b]) => [8 - radius * a, low, 8 - radius * b, 8 + radius * a, high, 8 + radius * b]));
    return [...disc(r, 0, 4, 0x4A4F5C), ...disc(r, 4, 5, YELLOW), ...disc(r * 0.9, 5, 5.4, 0xE8EDF2), ...cloth(0x5FA8E8, [6, 5.4, 6, 10, 9.4, 10])];
};

// Which columns belong to a round table, as [dx, dz].
export const columnsOf = size => {
    const list = [], r = Math.floor(size / 2);
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.hypot(x, z) <= size / 2 - 0.2) list.push([x, z]);
    return list;
};

export function addMachines(add) {
    const machine = (name, label, boxes, kind, what, more = {}) => add({
        name, label, cat: -1, kind, tiles: 'plain', boxes, furniture: {}, solid: false, sound: 'metal',
        walls: [[0, 0, 0, 1, 0.12, 1]], hex: 0xB4BCC6, machine: what, ...more
    });
    const SHOWN = { cat: MACHINES_TAB }, FLOOR = { support: [0, -1, 0] };

    machine('rail', 'Rails', finish(STRAIGHT, 0), 'rail', { rail: 'ns' }, { item: 'rail', help: 'join up, bend and climb by themselves', ...SHOWN, ...FLOOR });
    machine('rail_ew', 'Rails', finish(STRAIGHT, 1), 'rail', { rail: 'ew' }, { item: 'rail', ...FLOOR });
    CURVES.forEach((name, dir) => machine(`rail_${name}`, 'Rails', finish(CURVE, dir), 'rail', { rail: name }, { item: 'rail', ...FLOOR }));
    SIDES.forEach((s, dir) => {
        const slope = finish(STRAIGHT, dir).map(b => [...b.slice(0, 6), { ...b[6], rise: dir }]);
        machine(`rail_up_${s}`, 'Rails', slope, 'rail', { rail: `up_${s}` }, { item: 'rail', ...FLOOR, walls: [[0, 0, 0, 1, 0.5, 1]] });
    });
    SIDES.forEach((s, dir) => machine(dir ? `rail_stop_${s}` : 'rail_stop', 'Track stop', finish(STOP, dir), 'stop', { stop: dir }, { item: 'rail_stop', ...(dir ? {} : SHOWN), help: 'the wagon waits here and goes back', ...FLOOR, walls: [[0, 0, 0, 1, 0.5, 1]] }));
    machine('wagon', 'Mining wagon', finish(WAGON, 0), 'wagon', { wagon: true }, { ...SHOWN, help: 'put it on rails, then right click to ride' });

    for (const [name, { label, high, color }] of Object.entries(SPRINGS)) {
        machine(name, label, finish(springModel(color), 0), 'furniture', { launch: Math.sqrt(2 * 30 * high), high, color },
            { ...SHOWN, ...FLOOR, help: `shoots you ${high} blocks up`, solid: true, furniture: { on: 'top', turns: false }, walls: [[0.06, 0, 0.06, 0.94, 0.33, 0.94]], hex: color });
    }

    machine('elevator', 'Elevator', finish(PLATE, 0), 'furniture', { lift: true }, { ...SHOWN, help: 'stand on it: E up, Q down. Put several together for a big one', solid: true, furniture: { turns: false }, walls: [[0, 0, 0, 1, 0.12, 1]] });
    SIDES.forEach((s, dir) => machine(dir ? `elevator_button_${s}` : 'elevator_button', 'Elevator button', finish(BUTTON, dir), 'furniture', { call: true },
        { item: 'elevator_button', ...(dir ? {} : SHOWN), dir, furniture: { on: 'wall' }, use: 'call', help: 'calls the elevator to this floor', support: [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][dir], walls: finish([[5, 3, 0, 11, 13, 2]], dir) }));

    // The round table itself is drawn by turntable.js, because it turns.
    const whole = { solid: true, walls: [[0, 0, 0, 1, 1, 1]], use: 'spin', help: 'turns with all you build on it. Right click its side: fast, off, slow' };
    for (const [name, { label, size }] of Object.entries(TABLES)) {
        for (const [state, speed] of SPINS) {
            machine(name + state, label, [], 'table', { table: name, size, speed }, { item: name, ...(state ? {} : SHOWN), ...whole, icon: finish(TABLE_ICON(size), 0) });
        }
    }
    machine('turntable_part', 'Turntable', [], 'table', { part: true }, { item: 'turntable', ...whole, icon: [] });
}
