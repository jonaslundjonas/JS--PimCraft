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

    // Returns how many blocks were put back.
    undo() {
        const action = this.actions.pop();
        if (!action) return 0;
        for (let i = action.cells.length - 1; i >= 0; i--) this.world.set(...action.cells[i]);
        return action.cells.length;
    }
}
