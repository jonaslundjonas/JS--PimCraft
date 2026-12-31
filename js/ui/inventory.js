import { CATEGORIES, PLACEABLE } from '../world/blocks.js';
import { drawIcon } from './icons.js';

const $ = id => document.getElementById(id);

// The screen with every block. Choosing one puts it in the current hotbar slot.
export class Inventory {
    constructor(textures, onTake, onClose) {
        this.open = false;
        this.onTake = onTake;
        this.onClose = onClose;
        this.items = [];
        this.selected = 0;
        for (const [c, title] of CATEGORIES.entries()) {
            const heading = document.createElement('h3');
            heading.innerText = title;
            const grid = document.createElement('div');
            grid.className = 'inventory-grid';
            for (const block of PLACEABLE.filter(b => b.category === c)) {
                const button = document.createElement('button');
                button.className = 'inventory-item';
                button.title = button.ariaLabel = block.label;
                button.append(drawIcon(block, textures));
                const index = this.items.length;
                button.addEventListener('mouseenter', () => this.point(index));
                button.addEventListener('focus', () => this.point(index));
                button.addEventListener('click', () => this.take(index));
                grid.append(button);
                this.items.push({ block, button });
            }
            $('inventory-list').append(heading, grid);
        }
        $('inventoryClose').addEventListener('click', () => this.onClose());
        this.point(0);
    }

    show() {
        this.open = true;
        $('inventory').style.display = 'flex';
    }

    hide() {
        this.open = false;
        $('inventory').style.display = 'none';
        document.activeElement?.blur();
    }

    point(index) {
        this.items[this.selected].button.classList.remove('selected');
        this.selected = index;
        this.items[index].button.classList.add('selected');
        $('inventory-name').innerText = this.items[index].block.label;
    }

    take(index = this.selected) {
        this.onTake(this.items[index].block);
        this.onClose();
    }

    // For the controller: goes to the nearest item in that direction on the screen.
    move(dx, dy) {
        const middle = i => {
            const r = this.items[i].button.getBoundingClientRect();
            return [r.left + r.width / 2, r.top + r.height / 2];
        };
        const [x, y] = middle(this.selected);
        let best = -1, bestCost = Infinity;
        this.items.forEach((_, i) => {
            const [ix, iy] = middle(i);
            const ahead = (ix - x) * dx + (iy - y) * dy;
            if (ahead < 5) return;
            const cost = ahead + Math.abs((ix - x) * dy) * 3 + Math.abs((iy - y) * dx) * 3;
            if (cost < bestCost) { bestCost = cost; best = i; }
        });
        if (best < 0) return;
        this.point(best);
        this.items[best].button.scrollIntoView({ block: 'nearest' });
    }
}
