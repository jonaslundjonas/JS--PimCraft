import { PLACEABLE } from '../world/blocks.js';

const SIZE = 80;

export class Toolbar {
    constructor(textures, onChange) {
        this.onChange = onChange;
        this.index = 0;
        const root = document.getElementById('toolbar');
        this.slots = PLACEABLE.map((block, i) => {
            const slot = document.createElement('div');
            slot.className = 'slot';
            const number = document.createElement('span');
            number.className = 'slot-number';
            number.innerText = i < 9 ? i + 1 : '';
            slot.append(number, drawIcon(block, textures));
            slot.addEventListener('mousedown', () => this.select(i));
            root.appendChild(slot);
            return slot;
        });
        this.select(0);
    }

    get block() { return PLACEABLE[this.index]; }

    select(index) {
        if (index < 0 || index >= PLACEABLE.length) return;
        this.index = index;
        this.slots.forEach((slot, i) => slot.classList.toggle('active', i === index));
        this.slots[index].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        this.onChange(this.block);
    }

    scroll(step) { this.select((this.index + step + PLACEABLE.length) % PLACEABLE.length); }
}

// Draws a small cube with plain 2D canvas, so icons cost no WebGL contexts.
function drawIcon(block, { canvas: atlas, pixels }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const w = 24, h = 12, tall = 27, cx = SIZE / 2, top = 15;
    if (block.layer === 'glass') ctx.globalAlpha = 0.8;

    const face = (tile, a, b, c, d, e, f, shade) => {
        const t = pixels[tile];
        ctx.setTransform(a, b, c, d, e, f);
        ctx.drawImage(atlas, t.x, t.y, t.size, t.size, 0, 0, 1, 1);
        ctx.fillStyle = `rgba(0,0,0,${shade})`;
        ctx.fillRect(0, 0, 1, 1);
    };
    face(block.faces[2], w, h, -w, h, cx, top, 0);
    face(block.faces[0], w, h, 0, tall, cx - w, top + h, 0.15);
    face(block.faces[4], w, -h, 0, tall, cx, top + 2 * h, 0.3);
    return canvas;
}
