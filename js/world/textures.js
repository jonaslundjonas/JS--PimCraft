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
        glow: new THREE.MeshLambertMaterial({ map, emissive: 0xFFFF00, emissiveIntensity: 0.5 })
    };
    for (const layer of LAYERS) if (!materials[layer]) throw new Error(`No material for layer ${layer}`);

    return { canvas, pixels, uv, materials };
}
