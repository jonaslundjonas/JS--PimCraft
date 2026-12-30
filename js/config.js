// All tuning values live here. Speeds are real blocks per second.
export const CHUNK_SIZE = 16;
export const RENDER_DISTANCE = 3;      // chunks in every direction
export const WORLD_BOTTOM = -50;       // lowest generated layer
export const VOID_Y = -100;            // below this you have fallen out of the world
export const CHUNK_BUDGET_MS = 5;      // max time per frame spent loading chunks

export const GRAVITY = 30;

export const PLAYER = {
    eyeHeight: 1.75,
    height: 1.85,
    radius: 0.3,
    walkSpeed: 5,
    sprintSpeed: 8,
    flySpeed: 20,
    flyVerticalSpeed: 12,
    jumpVelocity: 15,
    response: 10,                      // how fast you reach the wanted speed
    maxHealth: 100,
    hurtCooldown: 1,                   // seconds of safety after a hit
    voidDamage: 20
};

export const REACH = { block: 6, mob: 4 };
export const ACTION_DELAY = 0.25;
export const MOUSE_SENSITIVITY = 0.002;

export const MOBS = {
    climbJump: 8.6,                    // just enough to get up one block
    spawnMin: 28,
    spawnMax: 48,
    bunny:  { max: 5, spawnPerSecond: 0.6, despawn: 70, health: 3, damage: 10 },
    hotdog: { max: 2, spawnPerSecond: 0.3, despawn: 90, health: 3, heal: 25 }
};

export const GLOW_LIGHTS = 16;         // nearest glowstones that light their surroundings
export const SHADOW_RANGE = 52;
