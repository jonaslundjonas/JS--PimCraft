import { BLOCKS, ID } from '../world/blocks.js';

const SIZE = 80;

// Draws a block with plain 2D canvas, so icons cost no WebGL contexts.
export function drawIcon(block, { canvas: atlas, pixels }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    if (block.furniture) { drawFurniture(ctx, block, { canvas: atlas, pixels }); return canvas; }
    if (block.flatIcon) {
        const n = block.flatIcon.length, size = n > 1 ? 32 : 50;
        block.flatIcon.forEach((name, i) => {
            const t = pixels[name];
            ctx.drawImage(atlas, t.x, t.y, t.size, t.size, (SIZE - size) / 2, (SIZE - size * n) / 2 + i * size, size, size);
        });
        return canvas;
    }

    const w = 24, h = 12, tall = 27, cx = SIZE / 2, top = 15;
    const project = (x, y, z) => [cx + (x - z) * w, top + (x + z) * h + (1 - y) * tall];
    const face = (name, origin, a, b, part, shade) => {
        const t = pixels[name];
        ctx.setTransform(a[0], a[1], b[0], b[1], origin[0], origin[1]);
        ctx.drawImage(atlas, t.x + part[0] * t.size, t.y + part[1] * t.size, part[2] * t.size, part[3] * t.size, 0, 0, 1, 1);
        if (!shade) return;
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = `rgba(0,0,0,${shade})`;
        ctx.fillRect(0, 0, 1, 1);
        ctx.globalCompositeOperation = 'source-over';
    };
    const minus = (p, q) => [p[0] - q[0], p[1] - q[1]];
    // Stairs look best from the side where you can see the steps.
    const boxes = block.boxes || [[0, 0, 0, 1, 1, 1]];
    for (const [x0, y0, z0, x1, y1, z1] of boxes) {
        const a = project(x0, y1, z0), b = project(x1, y1, z0), c = project(x0, y1, z1), d = project(x1, y1, z1);
        const down = [0, (y1 - y0) * tall];
        face(block.faces[2], a, minus(b, a), minus(c, a), [x0, z0, x1 - x0, z1 - z0], 0);
        face(block.faces[4], c, minus(d, c), down, [x0, 1 - y1, x1 - x0, y1 - y0], 0.15);
        face(block.faces[0], d, minus(b, d), down, [1 - z1, 1 - y1, z1 - z0, y1 - y0], 0.3);
    }
    return canvas;
}

// Furniture: every box in its own color, both halves of big pieces, as large as fits.
function drawFurniture(ctx, block, { canvas: atlas, pixels }) {
    const boxes = [];
    const collect = (b, [dx, dy, dz]) => (b.icon || b.boxes).forEach(box => boxes.push({ box, at: [box[0] + dx, box[1] + dy, box[2] + dz, box[3] + dx, box[4] + dy, box[5] + dz] }));
    collect(block, [0, 0, 0]);
    if (block.pair) collect(BLOCKS[ID[block.pair.name]], block.pair.step);
    const flat = (x, y, z) => [(x - z) * 24, (x + z) * 12 - y * 27];
    // The smallest frame around all corners.
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const { at } of boxes) for (const x of [at[0], at[3]]) for (const y of [at[1], at[4]]) for (const z of [at[2], at[5]]) {
        const [px, py] = flat(x, y, z);
        left = Math.min(left, px); right = Math.max(right, px); top = Math.min(top, py); bottom = Math.max(bottom, py);
    }
    const scale = Math.min(1.9, 66 / Math.max(right - left, bottom - top));
    const project = (x, y, z) => { const [px, py] = flat(x, y, z); return [SIZE / 2 + (px - (left + right) / 2) * scale, SIZE / 2 + (py - (top + bottom) / 2) * scale]; };
    const part = v => Math.max(0, Math.min(1, v));
    const face = ({ tile, color }, o, a, b, u0, v0, u1, v1, shade) => {
        const t = pixels[tile], e = [u0, v0, u1, v1].map(part);
        ctx.setTransform(a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]);
        ctx.drawImage(atlas, t.x + e[0] * t.size, t.y + e[1] * t.size, Math.max(1, (e[2] - e[0]) * t.size), Math.max(1, (e[3] - e[1]) * t.size), 0, 0, 1, 1);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = `rgb(${color.map(c => Math.round(c * shade * 255)).join()})`;
        ctx.fillRect(0, 0, 1, 1);
        ctx.globalCompositeOperation = 'source-over';
    };
    // What is further away first: a box is behind another when it ends before the other begins.
    const behind = ({ at: a }, { at: b }) => a[3] <= b[0] + 1e-6 || a[5] <= b[2] + 1e-6 || a[4] <= b[1] + 1e-6;
    const rest = [...boxes];
    while (rest.length) {
        let next = rest.findIndex(a => rest.every(b => a === b || behind(a, b) || !behind(b, a)));
        if (next < 0) next = 0;
        const [{ box, at }] = rest.splice(next, 1), paint = box[6];
        if (paint.layer === 'glass') ctx.globalAlpha = 0.45;
        const [x0, y0, z0, x1, y1, z1] = at, [bx0, by0, bz0, bx1, by1, bz1] = box;
        face(paint, project(x0, y1, z0), project(x1, y1, z0), project(x0, y1, z1), bx0, bz0, bx1, bz1, 1);
        face(paint, project(x0, y1, z1), project(x1, y1, z1), project(x0, y0, z1), bx0, 1 - by1, bx1, 1 - by0, 0.88);
        face(paint, project(x1, y1, z1), project(x1, y1, z0), project(x1, y0, z1), 1 - bz1, 1 - by1, 1 - bz0, 1 - by0, 0.72);
        ctx.globalAlpha = 1;
    }
}

// Draws a tool from the front, from the same parts as the model in your hand.
export function drawToolIcon(tool) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    const hex = c => '#' + c.toString(16).padStart(6, '0');
    // Things that point forward (blaster, drill, hook) are drawn from the side.
    const deep = Math.max(...tool.parts.map(p => p[3]), 0) > 0.3;
    const boxes = tool.parts.map(([color, w, h, d, x, y, z]) => {
        const wide = deep ? d : w, at = deep ? z : x;
        return { color, x0: at - wide / 2, x1: at + wide / 2, y0: y - h / 2, y1: y + h / 2, front: deep ? x + w / 2 : z + d / 2 };
    }).sort((a, b) => a.front - b.front);
    const low = k => Math.min(...boxes.map(b => b[k])), high = k => Math.max(...boxes.map(b => b[k]));
    const width = high('x1') - low('x0'), height = high('y1') - low('y0');
    const scale = 58 / Math.max(width, height);
    ctx.translate(SIZE / 2, SIZE / 2);
    if (height > width * 1.6) ctx.rotate(Math.PI / 5);
    for (const b of boxes) {
        const x = (b.x0 - low('x0') - width / 2) * scale, y = (height / 2 - (b.y1 - low('y0'))) * scale;
        const w = Math.max(3, (b.x1 - b.x0) * scale), h = Math.max(3, (b.y1 - b.y0) * scale);
        ctx.fillStyle = hex(b.color);
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x, y + h - 2, w, 2);
        ctx.fillRect(x + w - 2, y, 2, h);
    }
    return canvas;
}
