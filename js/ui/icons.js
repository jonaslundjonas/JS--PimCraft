const SIZE = 80;

// Draws a block with plain 2D canvas, so icons cost no WebGL contexts.
export function drawIcon(block, { canvas: atlas, pixels }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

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
