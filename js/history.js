import { AIR, BLOCKS } from './world/blocks.js';

const MAX_ACTIONS = 100;
const TOGETHER = 1500;          // ms; explosions of one chain are undone in one go

// Remembers which blocks each action changed, so it can be undone.
export class History {
    constructor(world) {
        this.world = world;
        this.actions = [];
        this.current = null;
        world.onBeforeSet = (x, y, z, old) => { if (this.current) this.current.cells.push([x, y, z, old]); };
    }

    clear() { this.actions = []; }

    // Runs a function and remembers what it changes.
    record(kind, change) {
        if (this.current) { change(); return; }
        const last = this.actions[this.actions.length - 1];
        const joined = kind === 'blast' && last && last.kind === 'blast' && performance.now() - last.time < TOGETHER;
        this.current = joined ? last : { kind, cells: [] };
        try { change(); } finally {
            const action = this.current;
            this.current = null;
            action.time = performance.now();
            if (!joined && action.cells.length) this.actions.push(action);
            if (this.actions.length > MAX_ACTIONS) this.actions.shift();
        }
    }

    // Lets something that takes longer, like a hole filling up, add to the action
    // that started it, so one undo takes all of it back.
    follow() {
        const action = this.current;
        if (!action) return change => change();
        return change => {
            const before = this.current;
            this.current = action;
            try { change(); } finally { this.current = before; }
        };
    }

    // Returns how many blocks were put back.
    undo() {
        const action = this.actions.pop();
        if (!action) return 0;
        for (let i = action.cells.length - 1; i >= 0; i--) {
            const [x, y, z, old] = action.cells[i];
            // Running water is not put back: if its source is still there, it comes by itself.
            this.world.set(x, y, z, BLOCKS[old]?.level > 0 ? AIR : old);
        }
        return action.cells.length;
    }
}
