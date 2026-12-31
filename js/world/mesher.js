import { CHUNK_SIZE, WORLD_BOTTOM } from '../config.js';
import { AIR, BLOCKS, ID, LAYERS, liquidHeight, shapeOf } from './blocks.js';
import { SEASONS } from './seasons.js';

const S = CHUNK_SIZE;
const P = S + 2;                        // the section plus one block around it
const at = (x, y, z) => (x + 1) + (z + 1) * P + (y + 1) * P * P;
const SHADE = [0.5, 0.68, 0.84, 1];     // darkness in corners, by how open they are

// Per face: normal, then 4 corners as x, y, z, u, v (seen from outside, counter-clockwise).
const FACES = [
    { n: [1, 0, 0],  c: [[1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [1, 1, 0, 1, 1], [1, 1, 1, 0, 1]] },
    { n: [-1, 0, 0], c: [[0, 0, 0, 0, 0], [0, 0, 1, 1, 0], [0, 1, 1, 1, 1], [0, 1, 0, 0, 1]] },
    { n: [0, 1, 0],  c: [[0, 1, 1, 0, 0], [1, 1, 1, 1, 0], [1, 1, 0, 1, 1], [0, 1, 0, 0, 1]] },
    { n: [0, -1, 0], c: [[0, 0, 0, 0, 0], [1, 0, 0, 1, 0], [1, 0, 1, 1, 1], [0, 0, 1, 0, 1]] },
    { n: [0, 0, 1],  c: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 0, 1]] },
    { n: [0, 0, -1], c: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [0, 1, 0, 1, 1], [1, 1, 0, 0, 1]] }
];
// For each corner: how to reach the three blocks that can darken it.
for (const face of FACES) {
    const axis = face.n.findIndex(v => v !== 0);
    const [a, b] = [0, 1, 2].filter(i => i !== axis);
    face.step = face.n[0] + face.n[2] * P + face.n[1] * P * P;
    const stride = [1, P * P, P];
    face.around = face.c.map(p => [(p[a] ? 1 : -1) * stride[a], (p[b] ? 1 : -1) * stride[b]]);
}

// True for blocks that hide what is behind them and darken corners.
const FULL = BLOCKS.map(b => b !== null && b.full);

const padded = new Uint8Array(P * P * P);

function fillPadded(world, chunk, data, y0) {
    for (let y = -1; y <= S; y++) {
        for (let z = -1; z <= S; z++) {
            const inner = y >= 0 && y < S && z >= 0 && z < S;
            for (let x = -1; x <= S; x++) {
                padded[at(x, y, z)] = inner && x >= 0 && x < S
                    ? data[x + z * S + y * S * S]
                    : world.get(chunk.x0 + x, y0 + y, chunk.z0 + z);
            }
        }
    }
}

// The color of the landscape for grass and leaves, plus a little variation per block.
function tint(block, x, y, z, terrain, tints, column, out) {
    const grain = 0.94 + terrain.random(x, y, z, 5) * 0.1;
    out[0] = out[1] = out[2] = grain;
    if (block.id === ID.grass || block.leafy) {
        out[0] *= tints[column];
        out[1] *= tints[column + 1];
        out[2] *= tints[column + 2];
    }
}

function addPlant(o, tile, x, y, z, random, color) {
    const size = 0.42 + random(9) * 0.1;
    const height = 0.55 + random(10) * 0.4;
    const cx = x + 0.35 + random(11) * 0.3, cz = z + 0.35 + random(12) * 0.3;
    for (const [dx, dz] of [[size, size], [size, -size]]) {
        for (const side of [1, -1]) {               // both sides, so it is lit the same from everywhere
            const v = o.pos.length / 3;
            const ax = cx - dx * side, az = cz - dz * side, bx = cx + dx * side, bz = cz + dz * side;
            o.pos.push(ax, y, az, bx, y, bz, bx, y + height, bz, ax, y + height, az);
            o.uv.push(tile.u0, tile.v0, tile.u1, tile.v0, tile.u1, tile.v1, tile.u0, tile.v1);
            for (let i = 0; i < 4; i++) {
                const shade = i < 2 ? 0.75 : 1.08;
                o.nor.push(0, 1, 0);
                o.col.push(color[0] * shade, color[1] * shade, color[2] * shade);
            }
            o.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
        }
    }
}

// What grows on the ground, if anything.
function plantFor(roll, meadow, flora, season) {
    const flowers = flora.flowers * season.flowers * (meadow > 0.35 ? 1 : flora.flowers > 0.2 ? 0.6 : 0.12);
    for (const [name, chance] of [
        ['plant_grass', season.snow ? 0.015 : flora.grass], ['plant_tall', season.snow ? 0 : flora.tall],
        ['plant_fern', season.snow ? 0 : flora.fern], ['plant_dead', flora.dead + (season.snow ? flora.grass * 0.08 : 0)],
        ['plant_shroom', season.snow ? 0 : flora.shrooms], ['flower', flowers]
    ]) {
        if (roll < chance) return name === 'flower' ? ['plant_red', 'plant_yellow', 'plant_blue'][Math.floor(roll * 1000) % 3] : name;
        roll -= chance;
    }
    return null;
}

// One flat rectangle: corners given as in FACES, but anywhere inside the block.
function addFace(o, face, tile, x, y, z, box, uv, shade, color) {
    const v = o.pos.length / 3;
    for (const p of face.c) {
        const px = p[0] ? box[3] : box[0], py = p[1] ? box[4] : box[1], pz = p[2] ? box[5] : box[2];
        o.pos.push(x + px, y + py, z + pz);
        o.nor.push(face.n[0], face.n[1], face.n[2]);
        // Without its own picture part, a box shows the part of the tile it covers.
        let s, t;
        if (uv) {
            s = p[3] ? uv[2] : uv[0];
            t = face.n[1] ? (p[4] ? uv[3] : uv[3] - 0.125) : (p[4] ? uv[3] : uv[1]);
        } else if (face.n[1]) {
            s = px; t = 1 - pz;
        } else {
            s = face.n[0] ? (face.n[0] > 0 ? 1 - pz : pz) : (face.n[2] > 0 ? px : 1 - px);
            t = py;
        }
        o.uv.push(tile.u0 + (tile.u1 - tile.u0) * s, tile.v0 + (tile.v1 - tile.v0) * t);
        o.col.push(color[0] * shade, color[1] * shade, color[2] * shade);
    }
    o.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
}

// Stairs, doors, windows, torches: everything that is not a whole cube.
function addShape(o, block, textures, x, y, z, here, color) {
    const nearby = (bx, by, bz) => padded[at(bx, by, bz)];
    for (const box of shapeOf(block, nearby, x, y, z)) {
        for (let f = 0; f < 6; f++) {
            const face = FACES[f];
            const axis = face.n.findIndex(v => v !== 0);
            const edge = face.n[axis] > 0 ? box[axis + 3] === 1 : box[axis] === 0;
            if (edge) {
                const next = padded[here + face.step];
                if (FULL[next] || (next === block.id && block.kind === 'window')) continue;
            }
            const shade = face.n[1] < 0 ? 0.7 : face.n[1] > 0 ? 1 : 0.92;
            addFace(o, face, textures.uv[block.faces[f]], x, y, z, box, block.faceUV, shade, color);
        }
    }
}

const WHITE = [1, 1, 1];

function addLiquid(o, block, textures, x, y, z, here) {
    const same = id => id !== AIR && BLOCKS[id].liquid === block.liquid;
    const covered = same(padded[here + P * P]);
    const height = covered ? 1 : liquidHeight(block);
    const tile = textures.uv[block.faces[0]];
    for (let f = 0; f < 6; f++) {
        const face = FACES[f];
        const id = padded[here + face.step];
        let low = 0;
        if (face.n[1] > 0) { if (covered) continue; }
        else if (FULL[id]) continue;
        else if (same(id)) {
            if (face.n[1] < 0) continue;
            low = same(padded[here + face.step + P * P]) ? 1 : liquidHeight(BLOCKS[id]);
            if (low >= height) continue;        // only show the step down to a lower flow
        }
        addFace(o, face, tile, x, y, z, [0, low, 0, 1, height, 1], null, 1, WHITE);
    }
}

// Builds one mesh per layer for a 16x16x16 section, with hidden faces left out.
export function buildSection(world, chunk, sy, textures, deep) {
    const data = chunk.sections.get(sy);
    if (!data) return [];
    const y0 = sy * S;
    const { terrain } = world;
    const season = SEASONS[world.season];
    const tints = chunk.tints(terrain);
    // The pictures of this season. Where not every tree changes, groups of trees do.
    const picture = (tile, x, z) => {
        const other = season.tiles[tile];
        if (!other || (season.share < 1 && terrain.random((chunk.x0 + x) >> 3, 0, (chunk.z0 + z) >> 3, 60) > season.share)) return tile;
        return other;
    };
    fillPadded(world, chunk, data, y0);
    const out = {};
    for (const layer of LAYERS) out[layer] = { pos: [], nor: [], uv: [], col: [], idx: [] };
    const color = [1, 1, 1];
    const shade = [1, 1, 1, 1];

    for (let y = 0, i = 0; y < S; y++) {
        for (let z = 0; z < S; z++) {
            for (let x = 0; x < S; x++, i++) {
                const id = data[i];
                if (id === AIR) continue;
                const block = BLOCKS[id];
                const o = out[block.layer];
                const here = at(x, y, z);
                if (block.liquid) { addLiquid(o, block, textures, x, y, z, here); continue; }
                if (block.boxes) { addShape(o, block, textures, x, y, z, here, WHITE); continue; }
                let tinted = false;

                for (let f = 0; f < 6; f++) {
                    const face = FACES[f];
                    const front = here + face.step;
                    const neighbour = padded[front];
                    const visible = !FULL[neighbour] && !(block.layer === 'glass' && neighbour !== AIR && BLOCKS[neighbour].layer === 'glass' && !BLOCKS[neighbour].boxes);
                    if (!visible || y0 + y + face.n[1] < WORLD_BOTTOM) continue;
                    if (!tinted) {
                        tint(block, chunk.x0 + x, y0 + y, chunk.z0 + z, terrain, tints, (x + z * S) * 3, color);
                        // Snow, blossom and autumn leaves already have the right color.
                        const changed = (id === ID.grass || block.leafy) && picture(block.faces[2], x, z) !== block.faces[2];
                        if (changed) color.fill(0.94 + terrain.random(chunk.x0 + x, y0 + y, chunk.z0 + z, 5) * 0.1);
                        tinted = true;
                    }

                    const t = textures.uv[picture(block.faces[f], x, z)];
                    const v = o.pos.length / 3;
                    for (let k = 0; k < 4; k++) {
                        const p = face.c[k], [a, b] = face.around[k];
                        const sideA = FULL[padded[front + a]], sideB = FULL[padded[front + b]];
                        const open = sideA && sideB ? 0 : 3 - sideA - sideB - FULL[padded[front + a + b]];
                        shade[k] = SHADE[open];
                        o.pos.push(x + p[0], y + p[1], z + p[2]);
                        o.nor.push(face.n[0], face.n[1], face.n[2]);
                        o.uv.push(p[3] ? t.u1 : t.u0, p[4] ? t.v1 : t.v0);
                        o.col.push(color[0] * shade[k], color[1] * shade[k], color[2] * shade[k]);
                    }
                    // Split the square along the brighter diagonal, so corners look round.
                    if (shade[0] + shade[2] >= shade[1] + shade[3]) o.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
                    else o.idx.push(v + 1, v + 2, v + 3, v + 1, v + 3, v);
                }

                const soil = id === ID.grass || id === ID.sand || id === ID.red_sand;
                if (soil && padded[here + P * P] === AIR) {
                    const wx = chunk.x0 + x, wy = y0 + y, wz = chunk.z0 + z;
                    const random = salt => terrain.random(wx, wy, wz, salt);
                    const meadow = Math.sin(wx * 0.11 + 2) * Math.sin(wz * 0.09);
                    const flora = terrain.flora(wx, wz);
                    const dry = id !== ID.grass;
                    const roll = random(8);
                    const name = dry ? (roll < flora.dead ? 'plant_dead' : null) : plantFor(roll, meadow, flora, season);
                    if (name) addPlant(out.cutout, textures.uv[name], x, y + 1, z, random, dry || name === 'plant_dead' ? WHITE : color);
                }
            }
        }
    }

    const meshes = [];
    for (const layer of LAYERS) {
        const o = out[layer];
        if (!o.idx.length) continue;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
        geometry.setIndex(o.idx);
        geometry.computeBoundingSphere();
        const mesh = new THREE.Mesh(geometry, textures.materials[layer]);
        mesh.position.set(chunk.x0, y0, chunk.z0);
        mesh.castShadow = !deep && (layer === 'opaque' || layer === 'glass');
        mesh.receiveShadow = layer !== 'glow';
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        meshes.push(mesh);
    }
    return meshes;
}
