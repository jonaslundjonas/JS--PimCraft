import { TILES, LAYERS } from './blocks.js';

const TILE = 64;
const COLUMNS = 8;
const names = Object.keys(TILES);
const ROWS = Math.ceil(names.length / COLUMNS);

function drawTile(ctx, { color, style }) {
    const size = TILE;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);

    if (style === 'glass') {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, size, size);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.moveTo(10, 54); ctx.lineTo(20, 44);
        ctx.moveTo(15, 59); ctx.lineTo(35, 39);
        ctx.stroke();
    } else if (style === 'brick') {
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        for (const y of [15, 31, 47]) ctx.fillRect(0, y, 64, 2);
        ctx.fillRect(32, 0, 2, 15); ctx.fillRect(10, 15, 2, 16); ctx.fillRect(42, 15, 2, 16);
        ctx.fillRect(32, 31, 2, 16); ctx.fillRect(10, 47, 2, 17); ctx.fillRect(42, 47, 2, 17);
    } else if (style === 'glow') {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 20; i++) ctx.fillRect(Math.random() * 64, Math.random() * 64, 4, 4);
        ctx.strokeStyle = '#DAA520';
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, size, size);
    } else if (style === 'planks') {
        for (let y = 0; y < 64; y += 16) {
            ctx.fillStyle = `rgba(0,0,0,${0.05 + (y % 32) / 200})`;
            ctx.fillRect(0, y, 64, 16);
            ctx.fillStyle = 'rgba(60,30,0,0.55)';
            ctx.fillRect(0, y + 14, 64, 2);
            ctx.fillRect(y % 32 ? 18 : 44, y, 2, 14);
        }
    } else if (style === 'cobble') {
        ctx.fillStyle = '#4c4c4c';
        ctx.fillRect(0, 0, 64, 64);
        const stones = [[2, 2, 24, 18], [30, 2, 32, 14], [2, 24, 16, 20], [22, 20, 22, 20], [48, 20, 14, 24], [2, 48, 28, 14], [34, 44, 28, 18]];
        stones.forEach(([x, y, w, h], i) => {
            ctx.fillStyle = ['#8f8f8f', '#7c7c7c', '#9b9b9b'][i % 3];
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.fillRect(x, y, w, 3);
        });
    } else if (style === 'marble') {
        ctx.strokeStyle = 'rgba(120,120,140,0.45)';
        ctx.lineWidth = 2;
        for (const [a, b, c, d] of [[0, 20, 30, 40], [30, 40, 64, 34], [20, 0, 44, 20], [44, 20, 64, 8], [10, 64, 30, 40]]) {
            ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.strokeRect(0, 0, size, size);
    } else if (style === 'metal') {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(4, 4, 56, 5); ctx.fillRect(4, 4, 5, 56);
        ctx.fillStyle = 'rgba(90,50,0,0.4)';
        ctx.fillRect(4, 55, 56, 5); ctx.fillRect(55, 4, 5, 56);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 5; i++) ctx.fillRect(16 + i * 7, 42 - i * 7, 7, 7);
    } else if (style === 'crystal') {
        for (const [x, y, w, shade] of [[4, 6, 24, 0.55], [34, 2, 26, 0.25], [10, 34, 20, 0.2], [34, 32, 26, 0.6]]) {
            ctx.fillStyle = `rgba(255,255,255,${shade})`;
            ctx.beginPath();
            ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + 14); ctx.lineTo(x + w / 2, y + 28); ctx.lineTo(x, y + 14);
            ctx.fill();
        }
    } else if (style === 'lava') {
        for (let i = 0; i < 26; i++) {
            ctx.fillStyle = ['#FFC400', '#FF8A00', '#B52A00', '#FFE66B'][i % 4];
            ctx.fillRect(Math.floor(Math.random() * 14) * 4, Math.floor(Math.random() * 15) * 4, 8 + Math.floor(Math.random() * 3) * 4, 4);
        }
    } else if (style === 'jelly') {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 5;
        ctx.strokeRect(5, 5, 54, 54);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(14, 14, 14, 7); ctx.fillRect(14, 14, 7, 14);
    } else {
        for (let i = 0; i < 200; i++) {
            const shade = Math.random() > 0.5 ? '0,0,0' : '255,255,255';
            ctx.fillStyle = `rgba(${shade},${Math.random() * 0.15})`;
            ctx.fillRect(
                Math.floor(Math.random() * size), Math.floor(Math.random() * size),
                Math.floor(Math.random() * 8) + 2, Math.floor(Math.random() * 8) + 2
            );
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, size, size);
    }
}

// In three.js r128 a shadow on this material also hides lamp light, which would
// make glowstone useless in caves. This keeps lamp light out of the shadow.
function lampsIgnoreShadow(material) {
    material.onBeforeCompile = shader => {
        const lights = THREE.ShaderChunk.lights_lambert_vertex
            .replace('#if NUM_DIR_LIGHTS > 0', 'vLampLight = vLightFront;\nvLightFront = vec3(0.0);\n#if NUM_DIR_LIGHTS > 0');
        shader.vertexShader = 'varying vec3 vLampLight;\n' + shader.vertexShader
            .replace('#include <lights_lambert_vertex>', lights);
        shader.fragmentShader = 'varying vec3 vLampLight;\n' + shader.fragmentShader
            .replace('#include <aomap_fragment>',
                'reflectedLight.directDiffuse += vLampLight * BRDF_Diffuse_Lambert(diffuseColor.rgb);\n#include <aomap_fragment>');
    };
    return material;
}

// Every block texture is painted into one image, so a whole chunk section
// can be drawn with a single material.
export function createBlockTextures() {
    const canvas = document.createElement('canvas');
    canvas.width = COLUMNS * TILE;
    canvas.height = ROWS * TILE;
    const ctx = canvas.getContext('2d');
    const pixels = {};
    const uv = {};
    const inset = 0.1;                  // keeps neighbouring tiles from bleeding in

    names.forEach((name, i) => {
        const px = (i % COLUMNS) * TILE;
        const py = Math.floor(i / COLUMNS) * TILE;
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, TILE, TILE);
        ctx.clip();
        ctx.translate(px, py);
        drawTile(ctx, TILES[name]);
        ctx.restore();
        pixels[name] = { x: px, y: py, size: TILE };
        uv[name] = {
            u0: (px + inset) / canvas.width,
            u1: (px + TILE - inset) / canvas.width,
            v0: 1 - (py + TILE - inset) / canvas.height,
            v1: 1 - (py + inset) / canvas.height
        };
    });

    const map = new THREE.CanvasTexture(canvas);
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestFilter;
    map.generateMipmaps = false;

    const materials = {
        opaque: lampsIgnoreShadow(new THREE.MeshLambertMaterial({ map })),
        glass: lampsIgnoreShadow(new THREE.MeshLambertMaterial({
            map, transparent: true, opacity: 0.6, side: THREE.DoubleSide
        })),
        glow: new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xFFFFFF, emissiveIntensity: 0.8 })
    };
    for (const layer of LAYERS) if (!materials[layer]) throw new Error(`No material for layer ${layer}`);

    return { canvas, pixels, uv, materials };
}
