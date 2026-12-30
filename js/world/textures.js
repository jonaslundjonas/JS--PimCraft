import { TILES, LAYERS } from './blocks.js';

const TILE = 64;
const COLUMNS = 8;
const names = Object.keys(TILES);
const ROWS = 8;                         // 512 x 512: smaller versions then never mix two tiles

function speckle(ctx, count, colors, min = 2, max = 6, y1 = TILE) {
    for (let i = 0; i < count; i++) {
        ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
        const w = min + Math.floor(Math.random() * (max - min)), h = min + Math.floor(Math.random() * (max - min));
        ctx.fillRect(Math.floor(Math.random() * TILE / 2) * 2, Math.floor(Math.random() * y1 / 2) * 2, w, h);
    }
}

// Blades, flowers and mushrooms on a see-through background.
function drawPlant(ctx, { plant, color }) {
    const blade = (x, height, lean, shade) => {
        ctx.fillStyle = shade;
        for (let i = 0; i < height; i += 4) ctx.fillRect(x + Math.round(lean * i / height), TILE - i - 4, i > height * 0.6 ? 3 : 5, 4);
    };
    const greens = ['#3F8F35', '#57AD48', '#74C65C'];
    if (plant === 'grass' || plant === 'tall') {
        const tall = plant === 'tall';
        for (let i = 0; i < (tall ? 11 : 8); i++) {
            blade(4 + i * (tall ? 5 : 7), (tall ? 34 : 18) + Math.random() * (tall ? 26 : 16), Math.random() * 16 - 8, greens[i % 3]);
        }
    } else if (plant === 'flower') {
        blade(30, 34, 0, greens[0]);
        blade(22, 14, -6, greens[1]);
        blade(38, 18, 6, greens[1]);
        ctx.fillStyle = color;
        ctx.fillRect(22, 16, 20, 12); ctx.fillRect(26, 12, 12, 20);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(26, 13, 6, 4);
        ctx.fillStyle = color === '#FFD93B' ? '#C9781E' : '#FFE98A';
        ctx.fillRect(28, 18, 8, 8);
    } else {
        ctx.fillStyle = '#F3E6CF';
        ctx.fillRect(26, 40, 12, 24);
        ctx.fillStyle = color;
        ctx.fillRect(14, 28, 36, 14); ctx.fillRect(20, 20, 24, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(20, 30, 6, 6); ctx.fillRect(34, 24, 6, 6); ctx.fillRect(42, 34, 5, 5);
    }
}

function drawTile(ctx, tile) {
    if (tile.plant) { drawPlant(ctx, tile); return; }
    const { color, style } = tile;
    const size = TILE;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);

    if (style === 'grass') {
        speckle(ctx, 130, ['rgba(255,255,170,0.13)', 'rgba(20,80,20,0.16)', 'rgba(140,220,90,0.18)'], 2, 7);
        speckle(ctx, 50, ['rgba(20,70,20,0.28)', 'rgba(190,240,120,0.3)'], 2, 4);
    } else if (style === 'grass_side') {
        speckle(ctx, 90, ['rgba(0,0,0,0.13)', 'rgba(255,220,170,0.12)'], 3, 8);
        for (let x = 0; x < 64; x += 4) {
            const drop = 12 + Math.floor(Math.random() * 4) * 4;
            ctx.fillStyle = '#4C9440';
            ctx.fillRect(x, 0, 4, drop);
            ctx.fillStyle = '#63AD52';
            ctx.fillRect(x, 0, 4, drop - 6);
        }
        speckle(ctx, 24, ['rgba(190,240,120,0.35)'], 2, 4, 10);
    } else if (style === 'stone') {
        speckle(ctx, 70, ['rgba(0,0,0,0.09)', 'rgba(255,255,255,0.09)'], 6, 18);
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        for (const [x, y, w, h] of [[6, 14, 16, 2], [20, 16, 2, 8], [36, 34, 18, 2], [36, 36, 2, 8], [10, 48, 12, 2], [46, 10, 10, 2]]) ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        for (const [x, y, w] of [[6, 16, 14], [38, 36, 16], [10, 50, 12], [46, 12, 10]]) ctx.fillRect(x, y, w, 2);
    } else if (style === 'bark') {
        for (let x = 0; x < 64; x += 4) {
            ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,210,160,0.1)';
            ctx.fillRect(x, 0, 4, 64);
            ctx.fillStyle = 'rgba(30,14,4,0.45)';
            ctx.fillRect(x, Math.floor(Math.random() * 14) * 4, 3, 8 + Math.floor(Math.random() * 3) * 4);
        }
    } else if (style === 'rings') {
        ctx.lineWidth = 3;
        for (let i = 4; i < 32; i += 7) {
            ctx.strokeStyle = i === 4 ? '#5C4033' : 'rgba(92,60,30,0.5)';
            ctx.strokeRect(i, i, 64 - 2 * i, 64 - 2 * i);
        }
        ctx.strokeStyle = '#5C4033';
        ctx.lineWidth = 6;
        ctx.strokeRect(1, 1, 62, 62);
    } else if (style === 'leaves') {
        speckle(ctx, 120, ['#2F6B28', '#4B9A3E', '#5DB04B', '#285C22'], 4, 10);
        speckle(ctx, 26, ['#1D4519', '#82CC62'], 2, 6);
    } else if (style === 'glass') {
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
    map.minFilter = THREE.NearestMipmapLinearFilter;    // calmer textures far away

    const materials = {
        opaque: lampsIgnoreShadow(new THREE.MeshLambertMaterial({ map, vertexColors: true })),
        glass: lampsIgnoreShadow(new THREE.MeshLambertMaterial({
            map, transparent: true, opacity: 0.6, side: THREE.DoubleSide
        })),
        plant: lampsIgnoreShadow(new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.5 })),
        glow: new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xFFFFFF, emissiveIntensity: 0.8 })
    };
    for (const layer of LAYERS) if (!materials[layer]) throw new Error(`No material for layer ${layer}`);

    return { canvas, pixels, uv, materials };
}
