import { TILES, LAYERS } from './blocks.js';

const TILE = 64;
const COLUMNS = 16;
const names = Object.keys(TILES);
const ROWS = 16;                        // powers of two: smaller versions then never mix two tiles
if (names.length > COLUMNS * ROWS) throw new Error('The texture sheet is full');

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
    if (plant === 'dead') {
        ctx.fillStyle = '#8A6238';
        for (const [x, y, w, h] of [[30, 34, 4, 30], [20, 26, 4, 18], [22, 40, 10, 4], [42, 20, 4, 20], [34, 36, 10, 4], [12, 18, 4, 12], [14, 28, 8, 4], [48, 12, 4, 12], [44, 22, 6, 4], [28, 18, 4, 18]]) ctx.fillRect(x, y, w, h);
    } else if (plant === 'fern') {
        for (let i = 0; i < 5; i++) {
            ctx.fillStyle = i % 2 ? '#3F8F3F' : '#2F7534';
            for (let k = 0; k < 12; k++) {
                const x = 32 + (i - 2) * k * 1.4, y = 60 - k * 4 + Math.abs(i - 2) * k * 1.1;
                ctx.fillRect(x - (12 - k) * 0.6, y, (12 - k) * 1.2, 3);
            }
        }
    } else if (plant === 'grass' || plant === 'tall') {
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

// Tiles with holes in them: ladder, door and torch.
function drawCutout(ctx, { color, style, upper }) {
    const bar = (shade, list) => { ctx.fillStyle = shade; for (const [x, y, w, h] of list) ctx.fillRect(x, y, w, h); };
    if (style === 'ladder') {
        bar(color, [[8, 0, 8, 64], [48, 0, 8, 64], [4, 6, 56, 7], [4, 22, 56, 7], [4, 38, 56, 7], [4, 54, 56, 7]]);
        bar('rgba(255,230,180,0.35)', [[8, 0, 2, 64], [48, 0, 2, 64], [4, 6, 56, 2], [4, 22, 56, 2], [4, 38, 56, 2], [4, 54, 56, 2]]);
    } else if (style === 'torch') {
        // The model uses the strip from 28 to 36, and the lowest 40 pixels.
        bar(color, [[24, 34, 16, 30]]);
        bar('#8F6844', [[28, 34, 3, 30]]);
        bar('#FF9A1F', [[24, 24, 16, 11]]);
        bar('#FFE98A', [[28, 26, 8, 8]]);
    } else {
        bar(color, [[0, 0, 64, 64]]);
        bar('rgba(70,35,8,0.55)', [[0, 0, 64, 3], [0, 61, 64, 3], [0, 0, 3, 64], [61, 0, 3, 64], [30, 0, 3, 64]]);
        bar('rgba(255,225,170,0.28)', [[4, 4, 25, 2], [34, 4, 26, 2], [4, 4, 2, 56], [34, 4, 2, 56]]);
        if (upper) {
            for (const [x, y] of [[9, 12], [38, 12], [9, 34], [38, 34]]) ctx.clearRect(x, y, 17, 17);
        } else {
            bar('rgba(70,35,8,0.35)', [[9, 12, 17, 40], [38, 12, 17, 40]]);
            bar('#E8C24A', [[52, 4, 6, 9]]);
        }
    }
}

// Faces for the inventory, on an 8 by 8 grid.
const FACES = {
    cow:     [['#5B3A26', [[0, 1, 8, 6]]], ['#F3EEE6', [[3, 1, 2, 3], [1, 5, 6, 2]]], ['#EBA6A6', [[2, 5, 4, 2]]], ['#D8D0C0', [[0, 0, 1, 1], [7, 0, 1, 1]]], ['#111111', [[1, 3, 1, 1], [6, 3, 1, 1], [3, 6, 1, 1], [4, 6, 1, 1]]]],
    pig:     [['#F2A0A8', [[0, 1, 8, 7]]], ['#D97C88', [[0, 0, 2, 2], [6, 0, 2, 2], [2, 4, 4, 3]]], ['#8F3F4C', [[3, 5, 1, 1], [4, 5, 1, 1]]], ['#111111', [[1, 3, 1, 1], [6, 3, 1, 1]]]],
    sheep:   [['#F4F1EA', [[0, 0, 8, 8]]], ['#D9B99A', [[1, 2, 6, 5]]], ['#111111', [[2, 3, 1, 1], [5, 3, 1, 1]]], ['#E08F8F', [[3, 5, 2, 1]]]],
    chicken: [['#FFFFFF', [[1, 1, 6, 6]]], ['#E8203A', [[3, 0, 2, 1], [3, 6, 2, 2]]], ['#F2A51F', [[2, 4, 4, 2]]], ['#111111', [[2, 3, 1, 1], [5, 3, 1, 1]]]],
    rabbit:  [['#A8784E', [[1, 3, 6, 5], [1, 0, 2, 4], [5, 0, 2, 4]]], ['#F0C7B0', [[2, 1, 1, 2], [5, 1, 1, 2]]], ['#F4EBDD', [[3, 6, 2, 2]]], ['#111111', [[2, 5, 1, 1], [5, 5, 1, 1]]], ['#E88A9A', [[3, 6, 2, 1]]]],
    llama:   [['#D9B98A', [[1, 2, 6, 6], [1, 0, 1, 2], [6, 0, 1, 2]]], ['#F4E6C8', [[2, 5, 4, 3]]], ['#111111', [[2, 4, 1, 1], [5, 4, 1, 1], [3, 6, 2, 1]]], ['#D22B2B', [[1, 2, 6, 1]]]],
    frog:    [['#5DB53C', [[0, 3, 8, 5], [1, 1, 2, 2], [5, 1, 2, 2]]], ['#F4F0C8', [[1, 6, 6, 2]]], ['#111111', [[1, 2, 1, 1], [6, 2, 1, 1], [1, 5, 6, 1]]], ['#8FDB5E', [[2, 3, 4, 1]]]],
    fish:    [['#FF8A2A', [[1, 2, 5, 4], [6, 1, 2, 2], [6, 5, 2, 2], [5, 3, 2, 2]]], ['#FFFFFF', [[3, 2, 1, 4]]], ['#111111', [[2, 3, 1, 1]]]],
    dachshund: [['#8A4B22', [[1, 0, 6, 6], [0, 1, 2, 5], [6, 1, 2, 5]]], ['#6E3A1C', [[0, 2, 1, 4], [7, 2, 1, 4]]], ['#B87440', [[2, 4, 4, 4], [2, 1, 1, 1], [5, 1, 1, 1]]], ['#111111', [[2, 2, 1, 1], [5, 2, 1, 1], [3, 5, 2, 1]]], ['#FF7A90', [[3, 7, 2, 1]]]],
    cat:     [['#E8933A', [[0, 1, 8, 7], [0, 0, 2, 1], [6, 0, 2, 1]]], ['#C46A1E', [[3, 1, 2, 2], [0, 4, 1, 1], [7, 4, 1, 1]]], ['#FFF1DC', [[2, 5, 4, 2]]], ['#8FE04A', [[1, 3, 2, 2], [5, 3, 2, 2]]], ['#111111', [[2, 3, 1, 2], [5, 3, 1, 2], [3, 6, 2, 1]]], ['#FF9DB0', [[3, 5, 2, 1]]]],
    turtle:  [['#3F7D3A', [[1, 1, 6, 4], [2, 0, 4, 1]]], ['#2C5A2A', [[2, 2, 1, 1], [5, 2, 1, 1], [3, 1, 2, 1], [3, 3, 2, 1], [1, 4, 6, 1]]], ['#8DB255', [[2, 5, 4, 3], [0, 5, 2, 1], [6, 5, 2, 1]]], ['#111111', [[2, 6, 1, 1], [5, 6, 1, 1]]]],
    panda:   [['#F6F3EC', [[0, 1, 8, 7]]], ['#26242A', [[0, 0, 2, 2], [6, 0, 2, 2], [1, 3, 2, 2], [5, 3, 2, 2]]], ['#FFFFFF', [[2, 3, 1, 1], [5, 3, 1, 1]]], ['#111111', [[3, 5, 2, 1], [3, 7, 2, 1]]]],
    monkey:  [['#7A4E2D', [[1, 0, 6, 8]]], ['#E8BE92', [[0, 2, 1, 3], [7, 2, 1, 3], [2, 2, 4, 2], [1, 4, 6, 3]]], ['#111111', [[2, 3, 1, 1], [5, 3, 1, 1], [3, 6, 2, 1]]], ['#B9825A', [[3, 4, 2, 1]]]]
};
function drawArt(ctx, art, grid = 8) {
    const n = TILE / grid;
    for (const [color, parts] of art) {
        ctx.fillStyle = color;
        for (const [x, y, w, h] of parts) ctx.fillRect(x * n, y * n, w * n, h * n);
    }
}

function drawTile(ctx, tile) {
    if (tile.plant) { drawPlant(ctx, tile); return; }
    if (tile.animal) { drawArt(ctx, FACES[tile.animal]); return; }
    if (tile.art) { drawArt(ctx, tile.art, tile.grid); return; }
    const { color, style } = tile;
    const size = TILE;
    if (style === 'ladder' || style === 'torch' || style === 'door') { drawCutout(ctx, tile); return; }
    ctx.globalAlpha = tile.alpha || 1;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 1;

    if (style === 'plain') {
        speckle(ctx, 30, ['rgba(0,0,0,0.035)'], 4, 14);
    } else if (style === 'timber') {
        // The grain of smooth wood: long soft lines.
        for (let y = 0; y < 64; y += 4) {
            ctx.fillStyle = `rgba(60,30,0,${[0.03, 0.1, 0.05, 0.14][(y / 4 * 7) % 4]})`;
            ctx.fillRect(0, y, 64, 2);
            ctx.fillRect((y * 11) % 48, y + 2, 16, 2);
        }
    } else if (style === 'cloth') {
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        for (let i = 0; i < 64; i += 4) { ctx.fillRect(i, 0, 2, 64); ctx.fillRect(0, i, 64, 2); }
    } else if (style === 'rug') {
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        for (let i = 0; i < 64; i += 4) ctx.fillRect(0, i, 64, 2);
        for (const [edge, shade] of [[4, 'rgba(255,255,255,0.75)'], [8, 'rgba(0,0,0,0.25)']]) {
            ctx.strokeStyle = shade;
            ctx.lineWidth = 3;
            ctx.strokeRect(edge, edge, 64 - edge * 2, 64 - edge * 2);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (const [x, y, w, h] of [[28, 20, 8, 24], [20, 28, 24, 8]]) ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(28, 28, 8, 8);
    } else if (style === 'wallpaper') {
        ctx.fillStyle = 'rgba(255,255,255,0.13)';
        for (let x = 0; x < 64; x += 16) ctx.fillRect(x, 0, 8, 64);
        ctx.fillStyle = tile.print;
        for (const [x, y] of [[10, 8], [42, 8], [26, 24], [58, 24], [10, 40], [42, 40], [26, 56], [58, 56]]) {
            ctx.fillRect(x, y - 4, 2, 10);
            ctx.fillRect(x - 4, y, 10, 2);
        }
    } else if (style === 'parquet') {
        for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) for (let i = 0; i < 4; i++) {
            const across = (x + y) % 2, [px, py, w, h] = across ? [x * 32, y * 32 + i * 8, 32, 8] : [x * 32 + i * 8, y * 32, 8, 32];
            ctx.fillStyle = ['rgba(255,220,160,0.18)', 'rgba(60,30,0,0.12)', 'rgba(255,220,160,0.07)', 'rgba(60,30,0,0.05)'][(i + x + y * 2) % 4];
            ctx.fillRect(px, py, w, h);
            ctx.fillStyle = 'rgba(60,30,0,0.4)';
            if (across) ctx.fillRect(px, py + 7, w, 1); else ctx.fillRect(px + 7, py, 1, h);
        }
    } else if (style === 'tiles') {
        ctx.fillStyle = tile.print;
        ctx.fillRect(0, 0, 32, 32); ctx.fillRect(32, 32, 32, 32);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        for (const [x, y] of [[0, 0], [32, 0], [0, 32], [32, 32]]) { ctx.fillRect(x + 2, y + 2, 26, 2); ctx.fillRect(x + 2, y + 2, 2, 26); }
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        for (const at of [30, 62]) { ctx.fillRect(at, 0, 2, 64); ctx.fillRect(0, at, 64, 2); }
    } else if (style === 'grass') {
        speckle(ctx, 130, tile.shades || ['rgba(255,255,170,0.13)', 'rgba(20,80,20,0.16)', 'rgba(140,220,90,0.18)'], 2, 7);
        speckle(ctx, 50, tile.shades || ['rgba(20,70,20,0.28)', 'rgba(190,240,120,0.3)'], 2, 4);
    } else if (style === 'grass_side') {
        speckle(ctx, 90, ['rgba(0,0,0,0.13)', 'rgba(255,220,170,0.12)'], 3, 8);
        for (let x = 0; x < 64; x += 4) {
            const drop = 12 + Math.floor(Math.random() * 4) * 4;
            ctx.fillStyle = (tile.cap || ['#4C9440'])[0];
            ctx.fillRect(x, 0, 4, drop);
            ctx.fillStyle = tile.cap ? tile.cap[1] : '#63AD52';
            ctx.fillRect(x, 0, 4, drop - 6);
        }
        if (!tile.cap) speckle(ctx, 24, ['rgba(190,240,120,0.35)'], 2, 4, 10);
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
        const shades = tile.shades || ['#2F6B28', '#4B9A3E', '#5DB04B', '#285C22', '#1D4519', '#82CC62'];
        speckle(ctx, 120, shades.slice(0, 4), 4, 10);
        speckle(ctx, 26, shades.slice(4), 2, 6);
    } else if (style === 'glass') {
        ctx.strokeStyle = color;
        ctx.lineWidth = 8;
        ctx.strokeRect(0, 0, size, size);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, size, size);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(10, 54); ctx.lineTo(20, 44);
        ctx.moveTo(15, 59); ctx.lineTo(35, 39);
        ctx.stroke();
    } else if (style === 'window') {
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        for (let i = 0; i < 5; i++) ctx.fillRect(12 + i * 3, 24 - i * 3, 4, 4);
        ctx.fillStyle = '#8A5A2E';
        for (const [x, y, w, h] of [[0, 0, 64, 7], [0, 57, 64, 7], [0, 0, 7, 64], [57, 0, 7, 64], [29, 0, 6, 64], [0, 29, 64, 6]]) ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#B07B45';
        for (const [x, y, w, h] of [[2, 2, 60, 2], [2, 2, 2, 60], [30, 7, 2, 50], [7, 30, 50, 2]]) ctx.fillRect(x, y, w, h);
    } else if (style === 'water') {
        speckle(ctx, 40, ['rgba(255,255,255,0.10)', 'rgba(10,40,140,0.14)'], 6, 18);
        speckle(ctx, 9, ['rgba(255,255,255,0.35)'], 3, 9);
    } else if (style === 'birch') {
        speckle(ctx, 40, ['rgba(0,0,0,0.05)'], 4, 12);
        ctx.fillStyle = '#3C3833';
        for (let i = 0; i < 11; i++) ctx.fillRect(Math.floor(Math.random() * 13) * 4, 2 + i * 6, 6 + Math.floor(Math.random() * 4) * 4, 2 + (i % 2) * 2);
    } else if (style === 'snow_side') {
        speckle(ctx, 90, ['rgba(0,0,0,0.13)', 'rgba(255,220,170,0.12)'], 3, 8);
        for (let x = 0; x < 64; x += 4) {
            ctx.fillStyle = '#F4F8FF';
            ctx.fillRect(x, 0, 4, 12 + Math.floor(Math.random() * 4) * 4);
        }
    } else if (style === 'stone_bricks') {
        speckle(ctx, 60, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.08)'], 4, 12);
        for (const [x, y, w, h] of [[0, 0, 64, 32], [-32, 32, 64, 32], [32, 32, 64, 32]]) {
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.fillRect(x + 2, y + 2, w - 4, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y, 2, h);
        }
    } else if (style === 'sandstone') {
        speckle(ctx, 60, ['rgba(120,80,20,0.1)', 'rgba(255,255,230,0.2)'], 4, 12);
        ctx.fillStyle = 'rgba(120,85,30,0.35)';
        for (const y of [14, 18, 46]) ctx.fillRect(0, y, 64, 2);
        ctx.fillStyle = 'rgba(255,255,230,0.5)';
        ctx.fillRect(0, 0, 64, 3);
    } else if (style === 'gravel') {
        speckle(ctx, 150, ['#6F6863', '#A59C95', '#807872', '#BDB4AC', '#5E5853'], 4, 9);
    } else if (style === 'obsidian') {
        speckle(ctx, 70, ['rgba(120,70,190,0.25)', 'rgba(0,0,0,0.35)', 'rgba(180,130,255,0.12)'], 3, 14);
    } else if (style === 'ore') {
        speckle(ctx, 70, ['rgba(0,0,0,0.09)', 'rgba(255,255,255,0.09)'], 6, 18);
        for (const [x, y] of [[10, 10], [38, 8], [24, 28], [46, 34], [8, 42], [32, 48]]) {
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(x - 2, y - 2, 14, 12);
            ctx.fillStyle = tile.gem[0];
            ctx.fillRect(x, y, 10, 8);
            ctx.fillStyle = tile.gem[1];
            ctx.fillRect(x, y, 5, 4);
        }
    } else if (style === 'books') {
        ctx.fillStyle = '#5E3D1E';
        ctx.fillRect(4, 5, 56, 23); ctx.fillRect(4, 36, 56, 23);
        const covers = ['#C0392B', '#2E6DB4', '#2E9E3A', '#D9A521', '#7D3FA8', '#E07B39'];
        for (const y of [5, 36]) {
            for (let x = 5, i = y; x < 56; i++) {
                const w = 5 + (i * 7) % 4, h = 17 + (i * 5) % 6;
                ctx.fillStyle = covers[i % 6];
                ctx.fillRect(x, y + 23 - h, w, h);
                ctx.fillStyle = 'rgba(255,255,255,0.45)';
                ctx.fillRect(x + 1, y + 27 - h, w - 2, 2);
                x += w + 1;
            }
        }
    } else if (style === 'hay') {
        for (let x = 0; x < 64; x += 2) {
            ctx.fillStyle = ['#C79B2A', '#E6C654', '#B98A1E', '#F0D670'][Math.floor(Math.random() * 4)];
            ctx.fillRect(x, 0, 2, 64);
        }
        ctx.fillStyle = '#A8432E';
        ctx.fillRect(0, 14, 64, 5); ctx.fillRect(0, 45, 64, 5);
    } else if (style === 'pumpkin') {
        ctx.fillStyle = 'rgba(140,60,0,0.45)';
        for (const x of [0, 14, 30, 46, 60]) ctx.fillRect(x, 0, 4, 64);
        if (tile.face) {
            ctx.fillStyle = '#FFF3A0';
            for (const [x, y, w, h] of [[12, 20, 12, 10], [16, 16, 6, 6], [40, 20, 12, 10], [42, 16, 6, 6], [12, 40, 40, 6], [16, 46, 8, 4], [30, 46, 8, 4], [44, 40, 8, 10]]) ctx.fillRect(x, y, w, h);
        }
    } else if (style === 'roof') {
        for (let y = 0; y < 64; y += 16) {
            for (let x = (y / 16) % 2 ? -8 : 0; x < 64; x += 16) {
                ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '0,0,0' : '255,180,140'},0.12)`;
                ctx.fillRect(x, y, 16, 16);
                ctx.fillStyle = 'rgba(60,10,5,0.5)';
                ctx.fillRect(x, y + 13, 16, 3); ctx.fillRect(x, y, 2, 16);
            }
        }
    } else if (style === 'cactus') {
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        for (let x = 4; x < 64; x += 12) ctx.fillRect(x, 0, 3, 64);
        ctx.fillStyle = '#F4F0C8';
        for (let i = 0; i < 20; i++) ctx.fillRect(9 + (i % 5) * 12, 3 + Math.floor(i / 5) * 16 + (i % 2) * 7, 3, 3);
    } else if (style === 'clay') {
        speckle(ctx, 50, ['rgba(0,0,0,0.06)', 'rgba(255,220,190,0.08)'], 6, 20);
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        for (const y of [0, 21, 42]) ctx.fillRect(0, y, 64, 2);
    } else if (style === 'spring') {
        speckle(ctx, 60, ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.1)'], 5, 14);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        for (const [x, y, w, h] of [[0, 0, 64, 4], [0, 60, 64, 4], [0, 0, 4, 64], [60, 0, 4, 64]]) ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(14, 12, 36, 36);
        ctx.fillStyle = tile.liquid[0];
        ctx.fillRect(18, 16, 28, 48);
        ctx.fillStyle = tile.liquid[1];
        for (const [x, y, h] of [[21, 20, 14], [29, 30, 20], [37, 18, 12], [40, 42, 16], [24, 46, 14]]) ctx.fillRect(x, y, 3, h);
    } else if (style === 'tnt') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        if (tile.top) {
            for (let y = 4; y < 64; y += 20) for (let x = 4; x < 64; x += 20) ctx.fillRect(x, y, 16, 16);
            ctx.fillStyle = '#F3E6CF';
            for (let y = 9; y < 64; y += 20) for (let x = 9; x < 64; x += 20) ctx.fillRect(x, y, 6, 6);
        } else {
            for (let x = 0; x < 64; x += 8) ctx.fillRect(x, 0, 2, 64);
            ctx.fillStyle = '#F7F2E6';
            ctx.fillRect(0, 19, 64, 26);
            ctx.fillStyle = '#1A1024';
            for (const [x, y, w, h] of [
                [6, 23, 15, 4], [11, 23, 5, 18],
                [25, 23, 4, 18], [29, 26, 3, 5], [32, 30, 3, 5], [35, 23, 4, 18],
                [43, 23, 15, 4], [48, 23, 5, 18]
            ]) ctx.fillRect(x, y, w, h);
        }
    } else if (style === 'lamp') {
        ctx.fillStyle = '#6E5030';
        for (const [x, y, w, h] of [[0, 0, 64, 6], [0, 58, 64, 6], [0, 0, 6, 64], [58, 0, 6, 64], [30, 0, 4, 64], [0, 30, 64, 4]]) ctx.fillRect(x, y, w, h);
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
        if (tile.moss) speckle(ctx, 46, ['#4C8A3C', '#66A850', '#3B6F30'], 4, 12);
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

// --- Liquids: one large picture that repeats over several blocks and drifts
// along with the current ---
const time = { value: 0 };
export function animateLiquids(seconds) { time.value = seconds; }

export const LIQUID_TILE = 4;           // blocks per repeat

function liquidPicture(base, layers) {
    const size = 256, canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (const { count, colors, width, height } of layers) {
        for (let i = 0; i < count; i++) {
            ctx.fillStyle = colors[i % colors.length];
            const w = width * (0.5 + Math.random()), h = height * (0.5 + Math.random());
            const x = Math.random() * size, y = Math.random() * size;
            // Drawn again across the edges, so the repeat does not show.
            for (const dx of [0, -size]) {
                for (const dy of [0, -size]) {
                    const px = Math.round((x + dx) / 4) * 4, py = Math.round((y + dy) / 4) * 4;
                    const pw = Math.max(4, Math.round(w / 4) * 4), ph = Math.max(4, Math.round(h / 4) * 4);
                    ctx.fillRect(px, py, pw, ph);
                    ctx.fillRect(px + 4, py - 4, Math.max(4, pw - 8), ph + 8);
                }
            }
        }
    }
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.NearestFilter;
    map.minFilter = THREE.NearestMipmapLinearFilter;
    return map;
}

// speed: how fast the current carries the picture. swell: height of the waves.
function flowing(material, speed, swell) {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
        if (before) before(shader, renderer);
        shader.uniforms.time = time;
        shader.vertexShader = 'uniform float time;\nattribute vec2 flow;\n' + shader.vertexShader
            .replace('#include <uv_vertex>', `
                #include <uv_vertex>
                // A standing surface drifts slowly to and fro.
                vUv += flow.x == 0.0 && flow.y == 0.0
                    ? vec2(sin(time * 0.25), cos(time * 0.19)) * 0.06 : -flow * time * ${speed.toFixed(2)};`)
            .replace('#include <begin_vertex>', `
                #include <begin_vertex>
                if (normal.y > 0.5) {
                    vec3 at = (modelMatrix * vec4(position, 1.0)).xyz;
                    transformed.y += (sin(at.x * 0.9 + time * 1.6) + cos(at.z * 0.7 + time * 1.2)) * ${swell.toFixed(3)};
                }`);
    };
    // Otherwise three.js would reuse the shader of a material that looks the same.
    material.customProgramCacheKey = () => `flowing-${speed}-${swell}`;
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
            map, vertexColors: true, transparent: true, side: THREE.DoubleSide, alphaTest: 0.02
        })),
        liquid: flowing(lampsIgnoreShadow(new THREE.MeshLambertMaterial({
            map: liquidPicture('#2F7FE0', [
                { count: 60, colors: ['rgba(20,70,190,0.35)', 'rgba(70,160,250,0.3)'], width: 60, height: 14 },
                { count: 46, colors: ['rgba(130,200,255,0.4)', 'rgba(20,80,200,0.3)'], width: 34, height: 6 },
                { count: 20, colors: ['rgba(255,255,255,0.5)'], width: 20, height: 2 }
            ]),
            vertexColors: true, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false
        })), 0.32, 0.018),
        lava: flowing(new THREE.MeshBasicMaterial({
            map: liquidPicture('#E8520A', [
                { count: 46, colors: ['#C93A06', '#F2720F', '#A82C04'], width: 46, height: 26 },
                { count: 40, colors: ['#FF9A1C', '#F2720F'], width: 30, height: 12 },
                { count: 26, colors: ['#FFD040', '#FFE98A'], width: 16, height: 6 }
            ]),
            side: THREE.DoubleSide
        }), 0.09, 0.012),
        cutout: lampsIgnoreShadow(new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.5 })),
        glow: new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xFFFFFF, emissiveIntensity: 0.8 })
    };
    for (const layer of LAYERS) if (!materials[layer]) throw new Error(`No material for layer ${layer}`);

    return { canvas, pixels, uv, materials };
}
