import { ID, blockName, isKnownBlock } from './world/blocks.js';
import { createTerrain, chunkCoord } from './world/terrain.js';
import { SEASON_NAMES } from './world/seasons.js';
import { DIFFICULTY, MOBS, PLAYER } from './config.js';

// Version 2: the original single-file game. Version 3: adds health and noTrees.
// Version 4: adds generation, which says how the landscape is made.
const VERSION = 4;

export function createSave(world, player, { build = false, season = 'summer', difficulty = 'normal', dragonSlain = false, animals = [], wagons = [] } = {}) {
    const mods = {};
    for (const [chunk, edits] of world.edits) {
        mods[chunk] = [...edits].map(([key, id]) => [key, blockName(id)]);
    }
    const eye = player.eye;
    return {
        version: VERSION,
        seed: world.terrain.seed,
        generation: world.terrain.generation,
        mode: build ? 'build' : 'adventure',
        season,
        difficulty,
        dragonSlain,
        animals,
        wagons,
        player: {
            position: { x: eye.x, y: eye.y, z: eye.z },
            rotation: { y: player.yawObject.rotation.y, x: player.pitchObject.rotation.x },
            health: player.health
        },
        noTrees: [...world.noTrees],
        mods
    };
}

// share: phones show their own sheet, with a choice of where to keep the file.
export async function downloadSave(data, share = false) {
    const name = `pimcraft-world-${Date.now()}.pimcraft`;
    const text = JSON.stringify(data);
    if (share) {
        const files = [new File([text], name, { type: 'application/json' })];
        if (navigator.canShare?.({ files })) {
            try { await navigator.share({ files }); return true; }
            catch (err) { if (err.name === 'AbortError') return false; }       // you closed it
        }
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
}

function number(value, fallback) { return Number.isFinite(value) ? value : fallback; }

// Checks everything before the running world is touched. Throws if it is not a save.
export function readSave(text) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || (!data.seed && !data.mods && !data.player)) {
        throw new Error('Not a PimCraft world');
    }
    if (data.version > VERSION) throw new Error('This world was saved by a newer PimCraft');

    const seed = { x: Math.floor(number(data.seed?.x, 0)), z: Math.floor(number(data.seed?.z, 0)) };
    // Saves from before there were lakes and caves keep their old landscape.
    const generation = data.version >= 4 ? number(data.generation, 1) : 1;
    const terrain = createTerrain(seed, generation);
    const edits = new Map();
    const noTrees = new Set(Array.isArray(data.noTrees) ? data.noTrees.map(String) : []);
    const legacy = !(data.version >= 3);

    for (const list of Object.values(data.mods || {})) {
        for (const [key, name] of list) {
            const [x, y, z] = String(key).split(',').map(Number);
            if (![x, y, z].every(Number.isInteger) || !isKnownBlock(name)) continue;
            const chunk = `${chunkCoord(x)},${chunkCoord(z)}`;
            if (!edits.has(chunk)) edits.set(chunk, new Map());
            edits.get(chunk).set(`${x},${y},${z}`, ID[name]);
            // The old game removed a whole tree once its lowest block was changed.
            if (legacy && name !== 'wood' && terrain.isTree(x, z) && y === terrain.height(x, z) + 1) {
                noTrees.add(`${x},${z}`);
            }
        }
    }

    const p = data.player;
    const position = p?.position;
    const valid = position && [position.x, position.y, position.z].every(Number.isFinite);
    return {
        seed, generation, edits, noTrees,
        build: data.mode === 'build',
        difficulty: Object.keys(DIFFICULTY).includes(data.difficulty) ? data.difficulty : null,
        dragonSlain: data.dragonSlain === true,
        season: SEASON_NAMES.includes(data.season) ? data.season : null,
        animals: (Array.isArray(data.animals) ? data.animals : []).filter(a => Array.isArray(a) && a[0] in MOBS.animals
            && a.slice(1, 4).length === 3 && a.slice(1, 4).every(Number.isFinite)).slice(0, MOBS.maxPlaced),
        wagons: (Array.isArray(data.wagons) ? data.wagons : []).filter(w => Array.isArray(w) && w.length >= 3 && w.slice(0, 3).every(Number.isInteger)).slice(0, 30)
            .map(w => [...w.slice(0, 3), ...w.slice(3, 7).filter(name => name !== 'air' && isKnownBlock(name))]),
        player: valid ? {
            x: position.x, y: position.y - PLAYER.eyeHeight, z: position.z,
            yaw: number(p.rotation?.y, 0),
            pitch: number(p.rotation?.x, 0),
            health: Math.max(1, Math.min(PLAYER.maxEnergy, number(p.health, PLAYER.maxHealth)))
        } : null
    };
}
