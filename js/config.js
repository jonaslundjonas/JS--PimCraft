// All tuning values live here. Speeds are real blocks per second.
export const CHUNK_SIZE = 16;
// Phones and tablets: fingers instead of a mouse, and less power.
export const PHONE = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
export const RENDER_DISTANCE = PHONE ? 4 : 5;      // chunks in every direction
export const VIEW = { distance: RENDER_DISTANCE };  // changes with the picture level, see quality.js
export const FARTHEST = PHONE ? 5 : 7;             // the most it can become
export const DEEP_DISTANCE = 3;        // deep caves are only drawn this close, in chunks
export const DEEP_Y = -16;             // below this counts as deep
export const WORLD_BOTTOM = -50;       // lowest generated layer
// The world you start in: every landscape is within 100 blocks, with a lake nearby.
export const FIRST_WORLD = { x: 125245, z: 308035 };
export const SEA_LEVEL = 0;             // lakes are filled up to here
export const VOID_Y = -100;            // below this you have fallen out of the world
export const CHUNK_BUDGET_MS = PHONE ? 3 : 4;      // max time per frame spent loading chunks

export const GRAVITY = 30;

export const PLAYER = {
    eyeHeight: 1.75,
    sitHeight: 1.05,                   // the same when you sit on something
    height: 1.85,
    radius: 0.3,
    walkSpeed: 7.5,
    sprintSpeed: 13,
    flySpeed: 30,
    flyVerticalSpeed: 16,
    jumpVelocity: 15,
    response: 10,                      // how fast you reach the wanted speed
    maxHealth: 100,
    maxEnergy: 150,                    // food can lift you above full health
    hurtCooldown: 1,                   // seconds of safety after a hit
    voidDamage: 20,
    lavaDrain: 20,                     // energy per second: about five seconds to live on Normal
    iceResponse: 1.5,                  // lower is more slippery
    speedBoost: 1.5
};

export const GAME_SELECTOR = 'https://jonaslundjonas.github.io/game-selector/';     // where Exit Game goes

export const REACH = 6;                 // for mining and building
export const BUILD_REACH = 12;          // the same in Build mode
export const ACTION_DELAY = 0.25;
export const MOUSE_SENSITIVITY = 0.002;

// For Adventure. crowd: how many enemies and how often. wait: how soon the
// worse ones appear. food: how often energy appears.
export const DIFFICULTY = {
    easy:   { label: 'Easy', help: 'FEWER ENEMIES, SOFT HITS, MORE FOOD', damage: 0.5, crowd: 0.5, wait: 2, health: 0.7, food: 1.6 },
    normal: { label: 'Normal', help: 'A FAIR FIGHT', damage: 1, crowd: 1, wait: 1, health: 1, food: 1 },
    hard:   { label: 'Hard', help: 'MANY STRONG ENEMIES, LITTLE FOOD', damage: 1.6, crowd: 1.7, wait: 0.4, health: 1.5, food: 0.6 }
};

export const MOBS = {
    lavaKills: 2.5,                    // seconds a creature lasts in lava, however strong it is
    climbJump: 8.6,                    // just enough to get up one block
    spawnMin: 28,
    spawnMax: 48,
    // after: seconds of play before this creature starts to appear
    bunny:  { max: 5, after: 0,   spawnPerSecond: 0.6,  despawn: 70, health: 3,  damage: 10 },
    hotdog: { max: 2, after: 0,   spawnPerSecond: 0.3,  despawn: 90, health: 3,  heal: 25 },
    slime:  { max: 3, after: 30,  spawnPerSecond: 0.1,  despawn: 80, health: 4,  damage: 8 },
    chili:  { max: 2, after: 75,  spawnPerSecond: 0.06, despawn: 80, health: 4,  damage: 12 },
    evilfrog: { max: 2, after: 50, spawnPerSecond: 0.07, despawn: 80, health: 5, damage: 10 },
    shadow: { max: 3, after: 130, spawnPerSecond: 0.08, despawn: 80, health: 4,  damage: 12 },
    golem:  { max: 1, after: 200, spawnPerSecond: 0.04, despawn: 80, health: 16, damage: 25 },
    king:   { health: 40, damage: 20, despawn: 150, bunniesNeeded: 10 },

    // after: seconds before it hunts. sees, loses: blocks. 
    // arrow: what a hit takes from far away and from close by, and the blocks between
    // which that changes. On Normal: 45 hits from far, about 17 while it circles you, 12 up close.
    // fry: so close that it is nearly over; burn: further away in the flames; ball: a fireball.
    dragon: { health: 90, after: 40, sees: 55, loses: 95, home: 150, reach: 20, close: 13, fry: 45, burn: 20, ball: 14,
        arrow: { weak: 2, strong: 8, near: 10, far: 60 } },

    // Friendly animals. Wild ones live in both modes, fish in every lake.
    animals: {
        cow: { health: 4 }, pig: { health: 3 }, sheep: { health: 3 }, llama: { health: 4 },
        chicken: { health: 1 }, rabbit: { health: 1 }, fish: { health: 1 }, frog: { health: 1 },
        turtle: { health: 3 }, panda: { health: 4 }, monkey: { health: 2 },
        dachshund: { health: 8 }, cat: { health: 6 }
    },
    wildAnimals: 9,
    wildFish: 9,
    wildTurtles: 3,
    animalDespawn: 80,
    maxPlaced: 80                      // animals you can put in one world
};

export const POWERUPS = {
    max: 6,
    spawnEvery: 8,                     // seconds; twice as fast when health is low
    lowHealth: 40,
    magnet: 3.2,                       // from here they fly towards you
    minDistance: 8,
    maxDistance: 32,
    dropChance: 0.35                   // when a creature is defeated
};

export const GAMEPAD = { deadZone: 0.18, lookSpeed: 3 };

// How many lamps can light the land at once. Every lamp makes every corner of
// the world more work, so none are used when there is nothing shining near you.
export const LAMP_STEPS = PHONE ? [0, 4] : [0, 4, 16];
export const LAMP_RANGE = 26;
export const SHADOW_RANGE = PHONE ? 34 : 60;
export const SHADOWS_PER_SECOND = PHONE ? 12 : 30;
export const DAY_SECONDS = 600;         // a full day and night
export const START_OF_DAY = 0.1;        // 0 is sunrise, 0.3 is noon, 0.6 is sunset
