import { AIR } from './blocks.js';
import { Chunk } from './chunk.js';
import { buildSection } from './mesher.js';
import { chunkCoord } from './terrain.js';

// Draws a few blocks apart from the world, for things that move.
// cells: [x, y, z, id] for each. Returns meshes; their zero is the zero of the world.
export function modelOf(world, cells) {
    const ids = new Map(cells.map(([x, y, z, id]) => [`${x},${y},${z}`, id]));
    const view = Object.create(world);
    view.spinners = [];
    view.get = (x, y, z) => ids.get(`${x},${y},${z}`) ?? AIR;
    view.getter = view.get;
    const chunks = new Map(), meshes = [];
    for (const [x, y, z, id] of cells) {
        const cx = chunkCoord(x), cz = chunkCoord(z), name = `${cx},${cz}`;
        if (!chunks.has(name)) chunks.set(name, new Chunk(cx, cz));
        chunks.get(name).set(x, y, z, id);
    }
    for (const chunk of chunks.values()) for (const sy of chunk.sections.keys()) meshes.push(...buildSection(view, chunk, sy, world.textures, false));
    return meshes;
}
