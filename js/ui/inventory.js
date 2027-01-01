import { PLACEABLE, TABS } from '../world/blocks.js';
import { eatersOf } from '../world/food.js';
import { WEAPONS } from '../weapons.js';
import { drawIcon, drawToolIcon } from './icons.js';

const HELP = {
    sit: 'you can sit on it', sleep: 'sleep until morning', switch: 'can be switched on and off', water: 'with running water', flush: 'it really flushes',
    piano: 'play it', radio: 'changes the music', clock: 'tells the time'
};
const $ = id => document.getElementById(id);

// The screen with every tool, animal, food and block, one tab for each kind.
// A tool goes in your hand; anything else goes in the current hotbar slot.
export class Inventory {
    constructor(textures, { onTake, onTool, onClose, onSlot, onMove, isBuild }) {
        Object.assign(this, { onTake, onTool, onClose, onSlot, onMove, isBuild });
        this.open = false;
        this.tabs = [];
        this.current = 0;

        this.addTab('Tools', WEAPONS.map((tool, index) => ({ label: tool.label, help: tool.help, tool: index, icon: drawToolIcon(tool) })));
        for (const { title, category } of TABS) {
            this.addTab(title, PLACEABLE.filter(b => b.category === category)
                .map(block => ({ label: block.label, block, icon: drawIcon(block, textures) })));
        }
        $('inventoryClose').addEventListener('click', () => this.onClose());
        this.showTab(0);
    }

    addTab(title, items) {
        const index = this.tabs.length;
        const head = document.createElement('button');
        head.className = 'inventory-tab';
        head.append(copyIcon(items[0].icon), title);
        head.addEventListener('click', () => this.showTab(index));
        $('inventory-tabs').append(head);

        const grid = document.createElement('div');
        grid.className = 'inventory-grid';
        items.forEach((item, i) => {
            const button = item.button = document.createElement('button');
            button.className = 'inventory-item';
            button.title = item.label;
            const name = document.createElement('span');
            name.innerText = item.label;
            button.append(item.icon, name);
            button.addEventListener('mouseenter', () => this.point(i));
            button.addEventListener('click', () => { this.point(i); this.take(); });
            grid.append(button);
        });
        $('inventory-list').append(grid);
        this.tabs.push({ title, head, grid, items, selected: 0 });
    }

    get tab() { return this.tabs[this.current]; }
    get item() { return this.tab.items[this.tab.selected]; }

    show() {
        this.open = true;
        document.body.classList.add('inventory-open');
        this.point(this.tab.selected);
    }

    hide() {
        this.open = false;
        document.body.classList.remove('inventory-open');
        document.activeElement?.blur();
    }

    // Each tab remembers what was selected in it.
    showTab(index) {
        this.current = (index + this.tabs.length) % this.tabs.length;
        this.tabs.forEach((t, i) => {
            t.head.classList.toggle('selected', i === this.current);
            t.grid.classList.toggle('selected', i === this.current);
        });
        this.point(this.tab.selected);
    }

    nextTab(step) {
        this.showTab(this.current + step);
        this.onMove();
    }

    point(index) {
        const { items } = this.tab;
        this.item.button.classList.remove('selected');
        this.tab.selected = Math.max(0, Math.min(items.length - 1, index));
        const { button, label, help, block } = this.item;
        button.classList.add('selected');
        if (this.open) button.scrollIntoView({ block: 'nearest' });
        const note = help ? help.toLowerCase() : block && block.help ? block.help : block && block.use ? HELP[block.use] : block && block.food ? eatersOf(block.food) : block && block.animal && !this.isBuild() ? 'can be placed in Build mode' : '';
        $('inventory-name').innerText = note ? `${label}: ${note}` : label;
    }

    // Left and right go through all items; up and down keep the column.
    move(dx, dy) {
        const { items, selected } = this.tab;
        const row = i => items[i].button.offsetTop;
        const columns = Math.max(1, items.filter((_, i) => row(i) === row(0)).length);
        const next = selected + dx + dy * columns;
        if (dx && (next < 0 || next >= items.length)) {
            this.showTab(this.current + dx);                    // on past the end: the next tab
            this.point(dx > 0 ? 0 : this.tab.items.length - 1);
        } else if (dy > 0 && next >= items.length) {
            if (row(selected) !== row(items.length - 1)) this.point(items.length - 1);
        } else if (next >= 0) this.point(next);
        this.onMove();
    }

    // stay: keep the inventory open and go to the next slot, to fill the hotbar quickly.
    take(stay = false) {
        const { block, tool } = this.item;
        if (block) this.onTake(block); else this.onTool(tool);
        if (!stay) this.onClose();
        else if (block) this.onSlot(1);
    }

    // Keys while the inventory is open. Returns true when the key was used.
    key(e) {
        const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
        if (arrows[e.code]) this.move(...arrows[e.code]);
        else if (e.code === 'KeyQ') this.nextTab(-1);
        else if (e.code === 'KeyE' || e.code === 'Tab') this.nextTab(e.shiftKey ? -1 : 1);
        else if (e.code === 'Enter' || e.code === 'Space') this.take(e.shiftKey);
        else return false;
        return true;
    }
}

function copyIcon(source) {
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext('2d').drawImage(source, 0, 0);
    return canvas;
}
