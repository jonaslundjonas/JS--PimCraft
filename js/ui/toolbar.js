import { BLOCKS, ID, PLACEABLE } from '../world/blocks.js';
import { drawIcon } from './icons.js';

const STORE = 'pimcraft-hotbar';
const START = ['planks', 'stone_bricks', 'window', 'door', 'stairs_roof', 'torch', 'glass', 'water', 'glowstone'];

// The nine blocks you carry. Fill the slots from the inventory.
export class Toolbar {
    constructor(textures, onChange) {
        this.textures = textures;
        this.onChange = onChange;
        this.index = 0;
        this.onTap = i => this.select(i);
        this.names = this.restore();
        const root = document.getElementById('toolbar');
        this.slots = this.names.map((name, i) => {
            const slot = document.createElement('div');
            slot.className = 'slot';
            slot.addEventListener('pointerdown', () => this.onTap(i));
            root.appendChild(slot);
            return slot;
        });
        this.names.forEach((_, i) => this.draw(i));
        this.select(0);
    }

    get block() { return BLOCKS[ID[this.names[this.index]]]; }

    draw(i) {
        const number = document.createElement('span');
        number.className = 'slot-number';
        number.innerText = i + 1;
        this.slots[i].replaceChildren(number, drawIcon(BLOCKS[ID[this.names[i]]], this.textures));
    }

    select(index) {
        if (index < 0 || index >= this.slots.length) return;
        this.index = index;
        this.slots.forEach((slot, i) => slot.classList.toggle('active', i === index));
        this.onChange(this.block);
    }

    scroll(step) { this.select((this.index + step + this.slots.length) % this.slots.length); }

    // Puts a block in the chosen slot, or jumps to it if you already carry it.
    take(name) {
        const known = this.names.indexOf(name);
        if (known >= 0) { this.select(known); return; }
        this.names[this.index] = name;
        this.draw(this.index);
        this.select(this.index);
        try { localStorage.setItem(STORE, JSON.stringify(this.names)); } catch { /* not remembered */ }
    }

    restore() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORE));
            const items = new Set(PLACEABLE.map(b => b.name));
            if (Array.isArray(saved) && saved.length === 9 && saved.every(n => items.has(n))) return saved;
        } catch { /* start with the standard set */ }
        return [...START];
    }
}
