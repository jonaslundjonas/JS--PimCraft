import { CHUNK_SIZE, WORLD_BOTTOM } from '../config.js';
import { AIR, BLOCKS, LAYERS } from './blocks.js';

const S = CHUNK_SIZE;

// Per face: normal, then 4 corners as x, y, z, u, v (seen from outside, counter-clockwise).
const FACES = [
    { n: [1, 0, 0],  c: [[1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [1, 1, 0, 1, 1], [1, 1, 1, 0, 1]] },
    { n: [-1, 0, 0], c: [[0, 0, 0, 0, 0], [0, 0, 1, 1, 0], [0, 1, 1, 1, 1], [0, 1, 0, 0, 1]] },
    { n: [0, 1, 0],  c: [[0, 1, 1, 0, 0], [1, 1, 1, 1, 0], [1, 1, 0, 1, 1], [0, 1, 0, 0, 1]] },
    { n: [0, -1, 0], c: [[0, 0, 0, 0, 0], [1, 0, 0, 1, 0], [1, 0, 1, 1, 1], [0, 0, 1, 0, 1]] },
    { n: [0, 0, 1],  c: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 0, 1]] },
    { n: [0, 0, -1], c: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [0, 1, 0, 1, 1], [1, 1, 0, 0, 1]] }
];

function faceVisible(block, neighbour) {
    if (neighbour === AIR) return true;
    return BLOCKS[neighbour].layer === 'glass' && block.layer !== 'glass';
}

// Builds one mesh per layer for a 16x16x16 section, with hidden faces left out.
export function buildSection(world, chunk, sy, textures) {
    const data = chunk.sections.get(sy);
    if (!data) return [];
    const y0 = sy * S;
    const out = {};
    for (const layer of LAYERS) out[layer] = { pos: [], nor: [], uv: [], idx: [] };

    for (let y = 0, i = 0; y < S; y++) {
        for (let z = 0; z < S; z++) {
            for (let x = 0; x < S; x++, i++) {
                const id = data[i];
                if (id === AIR) continue;
                const block = BLOCKS[id];
                const o = out[block.layer];

                for (let f = 0; f < 6; f++) {
                    const { n, c } = FACES[f];
                    const nx = x + n[0], ny = y + n[1], nz = z + n[2];
                    if (y0 + ny < WORLD_BOTTOM) continue;   // underside of the world
                    const inside = nx >= 0 && nx < S && ny >= 0 && ny < S && nz >= 0 && nz < S;
                    const neighbour = inside
                        ? data[nx + nz * S + ny * S * S]
                        : world.get(chunk.x0 + nx, y0 + ny, chunk.z0 + nz);
                    if (!faceVisible(block, neighbour)) continue;

                    const t = textures.uv[block.faces[f]];
                    const v = o.pos.length / 3;
                    for (const p of c) {
                        o.pos.push(x + p[0], y + p[1], z + p[2]);
                        o.nor.push(n[0], n[1], n[2]);
                        o.uv.push(p[3] ? t.u1 : t.u0, p[4] ? t.v1 : t.v0);
                    }
                    o.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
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
        geometry.setIndex(o.idx);
        geometry.computeBoundingSphere();
        const mesh = new THREE.Mesh(geometry, textures.materials[layer]);
        mesh.position.set(chunk.x0, y0, chunk.z0);
        mesh.castShadow = mesh.receiveShadow = layer !== 'glow';
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        meshes.push(mesh);
    }
    return meshes;
}
