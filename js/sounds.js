import { Sound, rnd } from './synth.js';

// How each sound is made. Every one has a few versions, so nothing sounds like
// a machine gun. level: how loud it is played. make() returns the samples.
const many = (count, level, make) => ({ count, level, make });

// What things are made of: how they ring when struck, and the dust and grit.
const MATERIALS = {
    stone: { ring: [[410, 0.06, 0.8], [1130, 0.045, 0.6], [2350, 0.03, 0.4]], thud: 130, grit: [2600, 900], dust: 0.55 },
    wood:  { ring: [[215, 0.11, 1], [520, 0.08, 0.7], [1040, 0.05, 0.4], [1720, 0.03, 0.2]], thud: 95, grit: [1500, 500], dust: 0.25 },
    grass: { ring: [[120, 0.05, 0.4]], thud: 85, grit: [3200, 1100], dust: 0.7 },
    sand:  { ring: [[95, 0.04, 0.25]], thud: 70, grit: [5200, 2200], dust: 0.9 },
    snow:  { ring: [[110, 0.05, 0.25]], thud: 75, grit: [2100, 700], dust: 0.8, crunch: true },
    leaf:  { ring: [[260, 0.03, 0.15]], thud: 0, grit: [6200, 3000], dust: 1, crunch: true },
    glass: { ring: [[1870, 0.32, 0.6], [3120, 0.26, 0.5], [4760, 0.2, 0.4], [6930, 0.14, 0.3]], thud: 0, grit: [7000, 5000], dust: 0.2 },
    metal: { ring: [[540, 0.5, 0.6], [1290, 0.42, 0.5], [2310, 0.34, 0.35], [3870, 0.22, 0.25]], thud: 110, grit: [4000, 2500], dust: 0.15 },
    jelly: { ring: [[150, 0.12, 0.6]], thud: 90, grit: [900, 300], dust: 0.3, wet: true }
};
export const MATERIAL_NAMES = Object.keys(MATERIALS);

// power 0..1: from a soft footstep to breaking a block.
function impact(s, m, { at = 0, power = 1, level = 1 } = {}) {
    if (m.thud) s.tone({ at, seconds: 0.06 + 0.07 * power, level: level * 0.75 * power, pitch: [m.thud * 1.7, m.thud, m.thud * 0.7], curve: 2 });
    s.struck(m.ring, { at, level: level * (0.35 + 0.5 * power), vary: 0.07 });
    const [from, to] = m.grit;
    s.noise({ at, seconds: 0.035 + 0.1 * power * (0.5 + m.dust), level: level * m.dust * (0.4 + 0.5 * power), type: 'band', from, to, narrow: 0.8 });
    if (m.crunch) s.noise({ at: at + 0.008, seconds: 0.07 + 0.08 * power, level: level * 0.9 * power + 0.3, type: 'band', from: from * 0.8, to, grain: 0.07, curve: 1 });
    if (m.wet) s.bubbles({ at, seconds: 0.08, count: 3, level: 0.3 * level, from: 180, to: 500 });
    return s;
}

const step = m => {
    const s = new Sound(0.2);
    impact(s, m, { power: rnd(0.22, 0.34), level: 0.8 });                    // heel
    impact(s, m, { at: rnd(0.045, 0.065), power: rnd(0.12, 0.2), level: 0.6 });  // toe
    return s.finish(0.8);
};
const land = m => impact(impact(new Sound(0.34), m, { power: 0.9 }), m, { at: 0.03, power: 0.5, level: 0.6 }).finish();
const place = m => impact(new Sound(0.36), m, { power: 0.6 }).noise({ seconds: 0.02, level: 0.2, type: 'high', from: 2500 }).finish();

const mine = (m, name) => {
    const s = new Sound(name === 'glass' ? 0.95 : 0.55);
    impact(s, m, { power: 1 });
    // The pieces that fall.
    for (let i = 0; i < 6; i++) impact(s, m, { at: 0.05 + i * rnd(0.025, 0.05), power: rnd(0.08, 0.35), level: 0.55 - i * 0.06 });
    if (name === 'glass') {
        for (let i = 0; i < 16; i++) {
            const f = rnd(2300, 7600);
            s.struck([[f, rnd(0.08, 0.3), 0.3], [f * 1.51, 0.1, 0.16]], { at: 0.01 + Math.pow(Math.random(), 1.6) * 0.5 });
        }
        s.noise({ seconds: 0.18, level: 0.6, type: 'high', from: 4200, curve: 3 });
    } else s.noise({ at: 0.03, seconds: 0.35, level: 0.35 * m.dust, type: 'band', from: m.grit[0] * 0.7, to: m.grit[1] * 0.6, grain: 0.12, curve: 1.6 });
    return s.press(1.4).finish();
};

function blast(seconds, deep, crackle) {
    const s = new Sound(seconds);
    s.noise({ seconds: 0.05, level: 1.3, type: 'high', from: 1500, curve: 3 });                         // the crack
    s.tone({ seconds: seconds * 0.55, level: 1.5, pitch: [deep * 3.4, deep * 1.5, deep, deep * 0.7], curve: 1.8, drive: 2 });    // the punch
    s.noise({ seconds: seconds * 0.95, level: 2.6, type: 'low', from: 2600, to: 60, narrow: 0.9, curve: 1.9 });       // the roar
    s.noise({ at: 0.09, seconds: seconds * 0.8, level: 1.2, type: 'low', from: 420, to: 45, curve: 1.2, attack: 0.08 });
    for (let i = 0; i < crackle; i++) impact(s, MATERIALS.stone, { at: 0.25 + Math.pow(Math.random(), 1.4) * seconds * 0.6, power: rnd(0.1, 0.5), level: rnd(0.1, 0.35) });
    return s.press(2.2).finish(1);
}

const whoosh = (seconds, low, high, level = 1) => new Sound(seconds)
    .noise({ seconds, level, type: 'band', from: low, to: high, narrow: 2, attack: seconds * 0.45, curve: 1.1 })
    .noise({ seconds, level: level * 0.4, type: 'band', from: low * 2.3, to: high * 1.8, narrow: 3, attack: seconds * 0.5, curve: 1.6 });

const note = n => 440 * Math.pow(2, (n - 69) / 12);
const chime = (s, n, at, level = 0.5, seconds = 0.7) => s
    .bell({ at, seconds, level, pitch: note(n), ratio: 3.01, depth: 0.9 })
    .struck([[note(n) * 2, seconds * 0.5, level * 0.3], [note(n) * 5.4, 0.06, level * 0.2]], { at, vary: 0 });

let pianoKey = 0;
export const SOUNDS = {
    // --- Blocks, per material ---
    ...Object.fromEntries(Object.entries(MATERIALS).flatMap(([name, m]) => [
        [`step-${name}`, many(5, name === 'glass' || name === 'metal' ? 0.1 : 0.2, () => step(m))],
        [`land-${name}`, many(2, 0.42, () => land(m))],
        [`place-${name}`, many(3, 0.55, () => place(m))],
        [`mine-${name}`, many(4, 0.62, () => mine(m, name))]
    ])),

    // --- Fighting ---
    swing: many(3, 0.34, () => whoosh(0.2, 500, 1700).finish()),
    hit: many(4, 0.6, () => new Sound(0.24)
        .tone({ seconds: 0.09, level: 1, pitch: [210, 95, 60], curve: 1.6, drive: 1 })
        .noise({ seconds: 0.07, level: 0.9, type: 'band', from: 1500, to: 500 })
        .noise({ seconds: 0.14, level: 0.5, type: 'low', from: 700, to: 150 }).press(1.6).finish()),
    kill: many(3, 0.55, () => new Sound(0.5)
        .noise({ seconds: 0.3, level: 1, type: 'band', from: 900, to: 2600, narrow: 0.8, attack: 0.02 })
        .tone({ seconds: 0.16, level: 0.7, pitch: [300, 520, 760], wave: 'soft' })
        .bubbles({ at: 0.05, seconds: 0.25, count: 7, level: 0.35, from: 500, to: 1500 }).finish()),
    smash: many(2, 0.85, () => impact(new Sound(0.7)
        .tone({ seconds: 0.4, level: 1.3, pitch: [170, 70, 42], curve: 2, drive: 1.5 })
        .noise({ seconds: 0.45, level: 1.4, type: 'low', from: 1500, to: 80 }), MATERIALS.stone, { power: 1 }).press(1.8).finish()),
    shoot: many(3, 0.5, () => new Sound(0.3)
        .noise({ seconds: 0.05, level: 1, type: 'band', from: 2600, to: 900 })
        .tone({ seconds: 0.12, level: 0.9, pitch: [820, 300, 150], wave: 'soft', curve: 1.8 })
        .noise({ at: 0.03, seconds: 0.2, level: 0.35, type: 'band', from: 1800, to: 3600, narrow: 2, attack: 0.05 }).finish()),
    throw: many(2, 0.4, () => whoosh(0.3, 320, 900).finish()),
    explode: many(3, 0.85, () => blast(1.5, 48, 9)),
    blast: many(3, 1, () => blast(2.9, 34, 22)),
    fuse: many(2, 0.4, () => new Sound(1.3)
        .noise({ seconds: 1.3, level: 1, type: 'high', from: 5200, curve: 0.5, attack: 0.04 })
        .noise({ seconds: 1.3, level: 1.6, type: 'band', from: 3600, grain: 0.012, curve: 0.4 }).finish()),
    fire: many(3, 0.55, () => new Sound(0.7)
        .noise({ seconds: 0.65, level: 1.3, type: 'low', from: 500, to: 1900, attack: 0.1 })
        .noise({ seconds: 0.6, level: 0.9, type: 'band', from: 1400, grain: 0.05, curve: 1 })
        .tone({ seconds: 0.3, level: 0.5, pitch: [90, 60], curve: 1 }).finish()),
    hurt: many(3, 0.65, () => new Sound(0.4)
        .tone({ seconds: 0.12, level: 1, pitch: [160, 75], curve: 1.5, drive: 1 })
        .voice({ seconds: 0.26, level: 0.8, pitch: [230, 205, 150], mouth: [[700, 1150, 2500], [560, 980, 2400]], breath: 0.25, rough: 0.05, shape: [0, 1, 0.6, 0] }).finish()),
    dead: many(1, 0.6, () => {
        const s = new Sound(2.4);
        [62, 58, 55, 50].forEach((n, i) => s.tone({ at: i * 0.28, seconds: 1.2, level: 0.5, pitch: [note(n), note(n) * 0.985], wave: 'soft', attack: 0.02 }));
        return s.tone({ at: 0.8, seconds: 1.5, level: 0.8, pitch: [62, 40], curve: 1.2 }).finish();
    }),

    // --- Moving ---
    jump: many(3, 0.2, () => whoosh(0.16, 350, 900).tone({ seconds: 0.08, level: 0.35, pitch: [130, 210] }).finish()),
    bounce: many(3, 0.55, () => new Sound(0.55)
        .tone({ seconds: 0.5, level: 1, pitch: [120, 260, 420, 330], wave: 'soft', vibrato: 0.12, speed: 17, curve: 1.4 })
        .bubbles({ seconds: 0.2, count: 5, level: 0.3, from: 250, to: 700 }).finish()),
    splash: many(3, 0.6, () => new Sound(0.95)
        .noise({ seconds: 0.16, level: 1.2, type: 'low', from: 1200, to: 300 })
        .noise({ at: 0.03, seconds: 0.6, level: 0.8, type: 'band', from: 3400, to: 900, attack: 0.03, curve: 1.8 })
        .bubbles({ at: 0.08, seconds: 0.6, count: 22, level: 0.32, from: 350, to: 1500 }).finish()),
    stroke: many(3, 0.26, () => new Sound(0.55)
        .noise({ seconds: 0.5, level: 0.9, type: 'low', from: 500, to: 1100, attack: 0.18, curve: 1 })
        .bubbles({ seconds: 0.4, count: 9, level: 0.3, from: 300, to: 900 }).finish()),
    hook: many(2, 0.55, () => new Sound(0.6)
        .struck([[1450, 0.12, 0.7], [2900, 0.08, 0.5], [4300, 0.05, 0.3]])
        .noise({ at: 0.02, seconds: 0.5, level: 0.7, type: 'band', from: 2200, to: 4200, grain: 0.06, narrow: 1.5, curve: 0.8 }).finish()),

    // --- Things ---
    door: many(3, 0.5, () => {
        const s = new Sound(0.75);
        // Hinges creak in little jerks, then the door knocks against the frame.
        for (let i = 0; i < 9; i++) s.tone({ at: i * rnd(0.026, 0.036), seconds: 0.035, level: 0.28, pitch: [rnd(330, 420) + i * 16, 420 + i * 18], wave: 'saw', curve: 1 });
        impact(s, MATERIALS.wood, { at: 0.33, power: 0.9 });
        return s.struck([[1900, 0.05, 0.4], [2800, 0.04, 0.3]], { at: 0.36 }).finish();
    }),
    chop: many(2, 0.7, () => {
        const s = new Sound(1.5);
        impact(s, MATERIALS.wood, { power: 1 });
        for (let i = 0; i < 12; i++) impact(s, MATERIALS.wood, { at: 0.12 + Math.pow(i / 12, 0.7) * 0.5, power: rnd(0.1, 0.4), level: 0.5 });
        s.noise({ at: 0.35, seconds: 0.9, level: 0.9, type: 'band', from: 5200, to: 2200, attack: 0.25, grain: 0.3, curve: 1.2 });
        impact(s, MATERIALS.wood, { at: 0.85, power: 1, level: 1.2 });
        return s.tone({ at: 0.85, seconds: 0.4, level: 1, pitch: [110, 48], curve: 2 }).finish();
    }),
    sizzle: many(2, 0.5, () => new Sound(1.2)
        .noise({ seconds: 1.15, level: 1, type: 'high', from: 4600, curve: 1.4, attack: 0.02 })
        .noise({ seconds: 0.9, level: 0.8, type: 'band', from: 2500, to: 6000, grain: 0.05 })
        .struck(MATERIALS.stone.ring, { at: 0.5, level: 0.4 }).finish()),
    magic: many(2, 0.42, () => {
        const s = new Sound(0.9);
        [79, 83, 86, 91].forEach((n, i) => chime(s, n, i * 0.045, 0.4, 0.6));
        return s.noise({ seconds: 0.5, level: 0.16, type: 'high', from: 6000, attack: 0.1 }).finish();
    }),
    select: many(2, 0.17, () => new Sound(0.07).struck([[1250, 0.035, 0.7], [2480, 0.02, 0.4]]).noise({ seconds: 0.01, level: 0.3, type: 'high', from: 3000 }).finish()),
    heal: many(2, 0.55, () => {
        const s = new Sound(1.1);
        // Two bites, then a warm little chord.
        for (const at of [0, 0.13]) s.noise({ at, seconds: 0.09, level: 1, type: 'band', from: 2400, to: 900, grain: 0.09, curve: 1 }).tone({ at, seconds: 0.05, level: 0.4, pitch: [170, 110] });
        [72, 76, 79].forEach((n, i) => chime(s, n, 0.26 + i * 0.06, 0.34));
        return s.finish();
    }),
    switch: many(2, 0.35, () => new Sound(0.12).struck([[1500, 0.03, 0.6], [820, 0.05, 0.6]]).struck([[2100, 0.02, 0.5]], { at: 0.045 }).noise({ seconds: 0.012, level: 0.4, type: 'high', from: 2600 }).finish()),
    clank: many(3, 0.4, () => new Sound(0.5).struck([[620, 0.25, 0.7], [1410, 0.2, 0.5], [2530, 0.12, 0.3]], { vary: 0.06 }).struck([[480, 0.2, 0.4]], { at: 0.07 }).tone({ seconds: 0.08, level: 0.5, pitch: [150, 90] }).finish()),
    rattle: many(3, 0.13, () => {
        const s = new Sound(0.34);
        for (const at of [0, 0.07, 0.19, 0.26]) s.struck([[rnd(380, 460), 0.07, 0.6], [rnd(1100, 1400), 0.05, 0.4]], { at }).noise({ at, seconds: 0.04, level: 0.3, type: 'band', from: 1800, to: 700 });
        return s.finish();
    }),
    ding: many(1, 0.35, () => chime(chime(new Sound(1.4), 84, 0, 0.5, 1), 79, 0.22, 0.45, 1.1).finish()),
    motor: many(2, 0.25, () => new Sound(0.9).tone({ seconds: 0.85, level: 0.8, pitch: [70, 120, 130, 125], wave: 'soft', attack: 0.1, curve: 0.8 }).noise({ seconds: 0.8, level: 0.25, type: 'band', from: 700, to: 900, attack: 0.1, curve: 1 }).finish()),
    spring: many(3, 0.55, () => new Sound(0.8).tone({ seconds: 0.7, level: 1, pitch: [150, 420, 300, 520, 400, 600], wave: 'soft', curve: 1.4, vibrato: 0.12, speed: 17 }).noise({ seconds: 0.05, level: 0.6, type: 'band', from: 900 }).finish()),
    flush: many(2, 0.4, () => new Sound(2.1)
        .noise({ seconds: 1.9, level: 1.2, type: 'band', from: 1500, to: 420, attack: 0.12, curve: 1.3 })
        .bubbles({ at: 0.9, seconds: 1, count: 12, level: 0.35, from: 160, to: 420 }).finish()),
    // One key of a piano; different ones, but always in tune with each other.
    piano: { count: 8, level: 0.45, make: () => {
        const n = [60, 62, 64, 67, 69, 72, 74, 76][pianoKey++ % 8], f = note(n);
        return new Sound(1.8).struck([1, 2, 3, 4, 5, 6].map(k => [f * k * (1 + 0.0004 * k * k), 1.7 / Math.sqrt(k), 0.7 / k ** 1.25]), { vary: 0 }).noise({ seconds: 0.02, level: 0.12, type: 'band', from: 900 }).finish();
    } },
    // An animal that eats: crunching, and a little smack of the lips.
    munch: many(4, 0.34, () => {
        const s = new Sound(0.3);
        for (const at of [0, rnd(0.09, 0.13)]) s.noise({ at, seconds: rnd(0.06, 0.09), level: 1, type: 'band', from: rnd(1900, 2900), to: 800, grain: 0.1, curve: 1 }).tone({ at, seconds: 0.05, level: 0.35, pitch: [rnd(150, 200), 105] });
        return s.finish();
    }),
    boost: many(1, 0.55, () => {
        const s = new Sound(1.3);
        [67, 71, 74, 79, 83].forEach((n, i) => chime(s, n, i * 0.06, 0.4, 0.8));
        return s.noise({ seconds: 0.4, level: 0.4, type: 'band', from: 700, to: 5000, narrow: 1.5, attack: 0.25 }).finish();
    }),
    victory: many(1, 0.65, () => {
        const s = new Sound(2.8);
        [[60, 0], [64, 0.13], [67, 0.26], [72, 0.39], [76, 0.65], [79, 0.65], [84, 0.65]].forEach(([n, at]) => {
            chime(s, n, at, 0.4, 1.4);
            s.tone({ at, seconds: 0.9, level: 0.25, pitch: note(n), wave: 'soft', attack: 0.02, vibrato: 0.004 });
        });
        return s.finish();
    }),

    // --- Animals ---
    cow: many(3, 0.55, () => {
        const f = rnd(92, 118);
        return new Sound(1.7).voice({ seconds: rnd(1.25, 1.6), level: 1, pitch: [f * 0.86, f, f * 1.12, f * 1.08, f * 0.8], breath: 0.06, rough: 0.012,
            mouth: [[240, 700, 2100], [330, 800, 2200], [560, 980, 2400], [480, 900, 2300], [280, 720, 2100]], shape: [0, 0.55, 1, 0.95, 0.6, 0] }).finish();
    }),
    pig: many(4, 0.5, () => {
        const s = new Sound(0.75), n = 1 + Math.floor(rnd(1, 3));
        for (let i = 0; i < n; i++) s.voice({ at: i * 0.2, seconds: rnd(0.14, 0.2), level: 1, pitch: [rnd(95, 130), rnd(130, 170), 100], breath: 0.9, rough: 0.12,
            mouth: [[420, 1300, 2600], [620, 1500, 2900]], shape: [0, 1, 0.8, 0], tremble: 0.75, speed: 34 });
        return s.finish();
    }),
    sheep: many(3, 0.5, () => {
        const f = rnd(270, 350);
        return new Sound(0.95).voice({ seconds: rnd(0.65, 0.9), level: 1, pitch: [f * 0.92, f, f * 0.97, f * 0.86], breath: 0.1, vibrato: 0.035, speed: 9.5, tremble: 0.62,
            mouth: [[450, 1100, 2500], [780, 1700, 2700], [740, 1650, 2650]], shape: [0, 1, 0.9, 0.75, 0] }).finish();
    }),
    chicken: many(4, 0.42, () => {
        const s = new Sound(1.05), f = rnd(430, 540);
        const cluck = (at, seconds, up, level) => s.voice({ at, seconds, level, pitch: [f, f * up, f * 0.85], breath: 0.16, rough: 0.03, mouth: [[850, 1900, 3300], [1150, 2300, 3700]], shape: [0, 1, 0.5, 0] });
        const n = Math.floor(rnd(2, 5));
        for (let i = 0; i < n; i++) cluck(i * rnd(0.13, 0.17), 0.075, 1.25, 0.65);
        cluck(n * 0.155, 0.26, 1.75, 1);
        return s.finish();
    }),
    rabbit: many(3, 0.2, () => new Sound(0.25).voice({ seconds: 0.1, level: 1, pitch: [900, 1350, 1100], breath: 0.3, mouth: [[1500, 3000, 4500]], shape: [0, 1, 0] })
        .noise({ at: 0.12, seconds: 0.06, level: 0.4, type: 'band', from: 2500, narrow: 1.2 }).finish()),
    llama: many(3, 0.42, () => {
        const f = rnd(210, 260);
        return new Sound(1.25).voice({ seconds: 1.15, level: 1, pitch: [f, f * 1.35, f * 1.5, f * 1.2, f * 0.85], breath: 0.12, vibrato: 0.02, speed: 7,
            mouth: [[320, 900, 2300], [380, 1050, 2400], [420, 1250, 2500], [340, 950, 2300]], shape: [0, 0.7, 1, 0.8, 0.4, 0] }).finish();
    }),
    frog: many(4, 0.42, () => {
        const s = new Sound(0.8), f = rnd(170, 230);
        // Rib-bit: a rough low part, then a short high one.
        s.voice({ seconds: 0.19, level: 0.8, pitch: [f * 0.8, f], breath: 0.1, tremble: 0.9, speed: 62, mouth: [[520, 1250, 2600], [700, 1500, 2700]], shape: [0, 1, 1, 0.3] });
        return s.voice({ at: 0.23, seconds: 0.17, level: 1, pitch: [f * 1.2, f * 1.75], breath: 0.1, tremble: 0.85, speed: 72, mouth: [[800, 1700, 2900], [1150, 2200, 3100]], shape: [0, 1, 0.9, 0] }).finish();
    }),
    fish: many(3, 0.45, () => new Sound(0.6)
        .noise({ seconds: 0.09, level: 1, type: 'low', from: 1700, to: 400 })
        .noise({ at: 0.12, seconds: 0.08, level: 0.7, type: 'low', from: 1400, to: 400 })
        .bubbles({ at: 0.05, seconds: 0.4, count: 12, level: 0.35, from: 400, to: 1300 }).finish()),

    turtle: many(3, 0.4, () => new Sound(0.9)
        .voice({ seconds: 0.5, level: 0.7, pitch: [rnd(150, 180), 210, 140], breath: 0.7, mouth: [[380, 900, 2200], [560, 1150, 2400], [400, 850, 2100]], shape: [0, 1, 0.7, 0] })
        .bubbles({ at: 0.25, seconds: 0.5, count: 9, level: 0.4, from: 350, to: 1000 }).finish()),
    panda: many(3, 0.45, () => {
        // A soft bleat, then a bite of bamboo.
        const f = rnd(230, 280);
        const s = new Sound(1.1).voice({ seconds: 0.5, level: 1, pitch: [f, f * 1.18, f * 0.9], breath: 0.22, vibrato: 0.03, speed: 11, tremble: 0.4,
            mouth: [[420, 1000, 2400], [650, 1250, 2500], [480, 1000, 2300]], shape: [0, 1, 0.7, 0] });
        for (const at of [0.62, 0.82]) s.noise({ at, seconds: 0.07, level: 0.8, type: 'band', from: 2100, to: 900, grain: 0.09, curve: 1 });
        return s.finish();
    }),
    monkey: many(4, 0.42, () => {
        // Oo-oo-oo, faster and higher, and a loud aah.
        const s = new Sound(1.25), f = rnd(330, 400), n = 3 + Math.floor(rnd(0, 2));
        for (let i = 0; i < n; i++) s.voice({ at: i * 0.15, seconds: 0.12, level: 0.6 + i * 0.1, pitch: [f * (1 + i * 0.1), f * (1.25 + i * 0.12), f * (1 + i * 0.1)], breath: 0.14,
            mouth: [[340, 800, 2300], [400, 900, 2400]], shape: [0, 1, 0.8, 0] });
        return s.voice({ at: n * 0.15 + 0.02, seconds: 0.3, level: 1, pitch: [f * 1.7, f * 2.2, f * 1.5], breath: 0.2, rough: 0.05,
            mouth: [[800, 1500, 2900], [980, 1700, 3100], [800, 1400, 2800]], shape: [0, 1, 0.8, 0] }).finish();
    }),

    dachshund: many(4, 0.42, () => {
        // One or two short barks.
        const s = new Sound(0.75), n = Math.random() < 0.6 ? 2 : 1, f = rnd(330, 400);
        for (let i = 0; i < n; i++) s.voice({ at: i * 0.26, seconds: 0.17, level: 1, pitch: [f * 0.9, f * 1.55, f * 0.75], breath: 0.3, rough: 0.07,
            mouth: [[450, 1100, 2400], [900, 1600, 2900], [480, 1000, 2400]], shape: [0, 1, 0.5, 0] });
        return s.finish();
    }),
    cat: many(4, 0.36, () => {
        const f = rnd(480, 580);
        return new Sound(0.95).voice({ seconds: rnd(0.6, 0.85), level: 1, pitch: [f * 0.85, f * 1.25, f * 1.2, f * 0.8], breath: 0.06, vibrato: 0.012, speed: 7,
            mouth: [[320, 2100, 3000], [850, 1700, 2900], [750, 1400, 2800], [380, 900, 2500]], shape: [0, 0.8, 1, 0.6, 0] }).finish();
    }),

    // --- Fireworks, crossbow and dragon ---
    rocket: many(3, 0.42, () => new Sound(1.1)
        .noise({ seconds: 0.12, level: 1, type: 'low', from: 900, to: 300 })
        .noise({ at: 0.02, seconds: 1, level: 0.8, type: 'band', from: 1400, to: 4200, narrow: 1.4, attack: 0.05, curve: 1.1 })
        .tone({ at: 0.05, seconds: 0.95, level: 0.3, pitch: [700, 1500, 2300], vibrato: 0.02, speed: 24, curve: 1.2 }).finish()),
    burst: many(4, 0.75, () => {
        // A dull boom high up, and then the crackling.
        const s = new Sound(1.9).tone({ seconds: 0.5, level: 1.4, pitch: [rnd(130, 160), 62, 40], curve: 2, drive: 1 })
            .noise({ seconds: 1, level: 1.4, type: 'low', from: 1500, to: 90, curve: 2.4 });
        return s.noise({ at: 0.25, seconds: 1.5, level: 1.1, type: 'high', from: 3200, grain: 0.006, curve: 0.9, attack: 0.15 }).press(1.5).finish();
    }),
    crossbow: many(3, 0.55, () => new Sound(0.4)
        .struck([[170, 0.16, 1], [420, 0.09, 0.7], [1130, 0.05, 0.5]], { bend: 0.25 })
        .noise({ seconds: 0.22, level: 0.6, type: 'band', from: 2600, to: 700, narrow: 1.5 }).finish()),
    thud: many(3, 0.45, () => impact(new Sound(0.25), MATERIALS.wood, { power: 0.8 }).finish()),
    clang: many(3, 0.5, () => new Sound(0.6).struck([[610, 0.35, 0.8], [1480, 0.3, 0.6], [2730, 0.2, 0.4], [4100, 0.12, 0.25]], { vary: 0.06 }).finish()),
    roar: many(2, 0.95, () => new Sound(3)
        .voice({ seconds: 2.7, level: 1, pitch: [52, 92, 78, 60, 38], breath: 0.6, rough: 0.12, tremble: 0.45, speed: 23,
            mouth: [[300, 800, 2000], [760, 1350, 2600], [640, 1150, 2400], [320, 800, 2000]], shape: [0, 1, 1, 0.8, 0.5, 0] })
        .noise({ seconds: 2.6, level: 0.9, type: 'low', from: 900, to: 160, attack: 0.25, curve: 1.1 })
        .tone({ seconds: 2.2, level: 0.6, pitch: [44, 62, 34], attack: 0.15, drive: 2 }).press(1.8).finish(1)),
    flame: many(2, 0.9, () => new Sound(2)
        .noise({ seconds: 1.9, level: 1.5, type: 'low', from: 500, to: 1500, attack: 0.12, curve: 0.9 })
        .noise({ seconds: 1.8, level: 0.8, type: 'band', from: 1900, grain: 0.06, attack: 0.1, curve: 0.8 })
        .tone({ seconds: 1.5, level: 0.5, pitch: [70, 52], curve: 0.9 }).press(1.5).finish()),
    flap: many(3, 0.5, () => new Sound(0.55).noise({ seconds: 0.5, level: 1.2, type: 'low', from: 260, to: 90, attack: 0.1, curve: 1.3 })
        .noise({ seconds: 0.3, level: 0.3, type: 'band', from: 700, to: 300, attack: 0.08 }).finish()),

    // --- Bubbles ---
    blow: many(3, 0.4, () => new Sound(0.5)
        .noise({ seconds: 0.3, level: 0.5, type: 'band', from: 700, to: 1500, attack: 0.06, curve: 1.2 })
        .tone({ at: 0.06, seconds: 0.26, level: 0.9, pitch: [rnd(260, 320), 560, 640], attack: 0.04, curve: 1.1, vibrato: 0.03, speed: 14 }).finish()),
    caught: many(3, 0.45, () => {
        const f = rnd(300, 360);
        return new Sound(0.7).tone({ seconds: 0.5, level: 1, pitch: [f, f * 1.5, f * 1.4, f * 2.1], attack: 0.03, curve: 1.1, vibrato: 0.05, speed: 11 })
            .bubbles({ at: 0.1, seconds: 0.4, count: 6, level: 0.25, from: 600, to: 1500 }).finish();
    }),
    pop: many(4, 0.5, () => {
        const f = rnd(700, 950);
        return new Sound(0.3).tone({ seconds: 0.06, level: 1, pitch: [f * 0.6, f * 1.7], curve: 1.2, attack: 0.002 })
            .noise({ seconds: 0.05, level: 0.8, type: 'band', from: 3200, to: 1400 })
            .bubbles({ at: 0.05, seconds: 0.15, count: 4, level: 0.25, from: 900, to: 2200 }).finish();
    }),

    // --- Enemies ---
    hop: many(3, 0.12, () => impact(new Sound(0.15), MATERIALS.grass, { power: 0.35 }).finish()),
    squish: many(4, 0.4, () => new Sound(0.35)
        .noise({ seconds: 0.22, level: 1, type: 'band', from: 260, to: 1100, narrow: 2.2, attack: 0.05, curve: 1 })
        .bubbles({ seconds: 0.2, count: 9, level: 0.5, from: 180, to: 700 })
        .tone({ seconds: 0.16, level: 0.5, pitch: [90, 180, 120] }).finish()),
    stomp: many(3, 0.55, () => impact(new Sound(0.5).tone({ seconds: 0.35, level: 1.2, pitch: [95, 48, 36], curve: 1.8, drive: 1 })
        .noise({ seconds: 0.35, level: 0.8, type: 'low', from: 500, to: 90 }), MATERIALS.stone, { at: 0.01, power: 0.8, level: 0.7 }).finish()),
    growl: many(3, 0.42, () => new Sound(0.85).voice({ seconds: 0.8, level: 1, pitch: [105, 135, 90, 74], breath: 0.4, rough: 0.09, tremble: 0.6, speed: 27,
        mouth: [[380, 1000, 2300], [560, 1250, 2500], [420, 980, 2200]], shape: [0, 0.8, 1, 0.6, 0] }).finish()),
    croak: many(3, 0.55, () => new Sound(1).voice({ seconds: 0.85, level: 1, pitch: [62, 84, 70, 52], breath: 0.25, rough: 0.05, tremble: 0.88, speed: 31,
        mouth: [[260, 800, 2100], [520, 1150, 2400], [330, 900, 2200]], shape: [0, 1, 1, 0.8, 0] }).finish()),
    tongue: many(3, 0.5, () => new Sound(0.35).noise({ seconds: 0.12, level: 0.7, type: 'band', from: 900, to: 3000, narrow: 2, attack: 0.04 })
        .tone({ at: 0.08, seconds: 0.1, level: 0.8, pitch: [260, 900], wave: 'soft' }).noise({ at: 0.14, seconds: 0.08, level: 1, type: 'low', from: 1600, to: 300 }).finish()),
    spit: many(3, 0.4, () => new Sound(0.45).voice({ seconds: 0.35, level: 1, pitch: [330, 520, 240], breath: 0.6, rough: 0.08, mouth: [[600, 1500, 3000], [900, 1900, 3200]], shape: [0, 1, 0.4, 0] }).finish()),
    king: many(1, 0.95, () => {
        const s = new Sound(3);
        // A roar, over a slow drum.
        s.voice({ seconds: 2.2, level: 1.5, pitch: [68, 98, 112, 84, 55], breath: 0.45, rough: 0.07, tremble: 0.35, speed: 22,
            mouth: [[300, 750, 2100], [620, 1100, 2500], [700, 1250, 2600], [420, 900, 2200]], shape: [0, 0.8, 1, 0.9, 0.5, 0] });
        for (const at of [0, 0.55, 1.1]) s.tone({ at, seconds: 0.7, level: 1, pitch: [110, 52, 40], curve: 2, drive: 1 });
        return s.press(1.5).finish();
    }),

    // --- Nature around you ---
    squawk: many(3, 0.3, () => {
        const f = rnd(1500, 1900);
        return new Sound(0.45).tone({ seconds: 0.2, level: 1, pitch: [f, f * 1.5, f * 0.7], attack: 0.006, curve: 1, vibrato: 0.12, speed: 55 })
            .noise({ at: 0.03, seconds: 0.3, level: 0.35, type: 'band', from: 1500, to: 600, grain: 0.03, attack: 0.02 }).finish();
    }),
    chirp: many(6, 0.1, () => {
        const s = new Sound(1.5), base = rnd(2300, 3900), kind = Math.floor(rnd(0, 3)), n = Math.floor(rnd(2, 7));
        for (let i = 0; i < n; i++) {
            const at = i * rnd(0.1, 0.17), f = base * rnd(0.9, 1.12);
            const line = kind === 0 ? [f, f * 1.4, f * 1.1] : kind === 1 ? [f * 1.35, f * 0.95] : [f, f * 1.12, f, f * 1.12, f];
            s.tone({ at, seconds: rnd(0.05, 0.11), level: rnd(0.5, 1), pitch: line, attack: 0.012, curve: 0.8, vibrato: kind === 2 ? 0.05 : 0.01, speed: 40 });
        }
        return s.finish();
    }),
    cricket: many(4, 0.1, () => {
        const s = new Sound(0.8), f = rnd(4100, 4900), n = Math.floor(rnd(3, 6));
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) s.tone({ at: i * 0.13 + k * 0.022, seconds: 0.017, level: 0.8, pitch: f, attack: 0.004, curve: 0.6 });
        return s.finish();
    }),
    owl: many(2, 0.26, () => {
        const s = new Sound(2), f = rnd(330, 390);
        for (const [at, seconds] of [[0, 0.32], [0.5, 0.16], [0.72, 0.75]]) s.tone({ at, seconds, level: 1, pitch: [f * 0.94, f, f * 0.96], wave: 'soft', attack: 0.06, curve: 0.9 })
            .noise({ at, seconds, level: 0.1, type: 'band', from: f * 2, narrow: 2, attack: 0.05 });
        return s.finish();
    }),
    lap: many(5, 0.24, () => new Sound(1.8)
        .noise({ seconds: 1.7, level: 1, type: 'low', from: 380, to: 750, attack: 0.6, curve: 1.2 })
        .bubbles({ at: 0.3, seconds: 1.1, count: 8, level: 0.16, from: 300, to: 900 }).finish()),
    drip: many(4, 0.3, () => {
        const f = rnd(900, 1700);
        return new Sound(0.5).tone({ seconds: 0.07, level: 1, pitch: [f, f * 1.9], curve: 1.4 }).tone({ at: 0.05, seconds: 0.1, level: 0.4, pitch: [f * 0.6, f * 0.9] }).finish();
    }),
    rumble: many(3, 0.34, () => new Sound(3)
        .noise({ seconds: 3, level: 1, type: 'low', from: 120, to: 70, attack: 1, curve: 1.2 })
        .tone({ seconds: 2.6, level: 0.4, pitch: [47, 41], attack: 0.8 }).finish()),
    bubble: many(4, 0.34, () => new Sound(0.6)
        .tone({ seconds: 0.16, level: 1, pitch: [70, 150], curve: 1.2, drive: 1 })
        .noise({ at: 0.1, seconds: 0.35, level: 0.35, type: 'band', from: 900, grain: 0.05 }).finish())
};
