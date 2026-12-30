import { MOUSE_SENSITIVITY } from './config.js';

// Keyboard and mouse state. The rest of the game only reads from here.
export class Input {
    constructor() {
        this.enabled = false;           // true while the mouse is captured
        this.keys = new Set();
        this.mine = false;
        this.place = false;
        this.lookX = 0;
        this.lookY = 0;
        this.onAction = () => {};       // 'mine' | 'place', at the moment of the click
        this.onFly = () => {};
        this.onSelect = () => {};       // (index)
        this.onScroll = () => {};       // (+1 | -1)
        this.onLockChange = () => {};   // (locked)

        document.addEventListener('keydown', e => this.keyDown(e));
        document.addEventListener('keyup', e => this.keys.delete(e.code));
        document.addEventListener('mousemove', e => {
            if (!this.enabled) return;
            this.lookX += (e.movementX || 0) * MOUSE_SENSITIVITY;
            this.lookY += (e.movementY || 0) * MOUSE_SENSITIVITY;
        });
        document.addEventListener('mousedown', e => {
            if (!this.enabled) return;
            if (e.button === 0) { this.mine = true; this.onAction('mine'); }
            if (e.button === 2) { this.place = true; this.onAction('place'); }
        });
        document.addEventListener('mouseup', e => {
            if (e.button === 0) this.mine = false;
            if (e.button === 2) this.place = false;
        });
        document.addEventListener('wheel', e => {
            if (this.enabled && e.deltaY !== 0) this.onScroll(e.deltaY > 0 ? 1 : -1);
        });
        document.addEventListener('contextmenu', e => e.preventDefault());
        document.addEventListener('pointerlockchange', () => {
            this.enabled = document.pointerLockElement === document.body;
            this.release();
            this.onLockChange(this.enabled);
        });
        window.addEventListener('blur', () => this.release());
    }

    keyDown(e) {
        if (!this.enabled) return;
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        this.keys.add(e.code);
        if (e.repeat) return;
        if (e.code === 'KeyF') this.onFly();
        if (e.key >= '1' && e.key <= '9') this.onSelect(Number(e.key) - 1);
    }

    // Let go of everything, so nothing sticks when the game loses focus.
    release() {
        this.keys.clear();
        this.mine = this.place = false;
        this.lookX = this.lookY = 0;
    }

    capture() {
        // Browsers refuse a new capture for about a second after Esc.
        const request = document.body.requestPointerLock();
        if (request && request.catch) request.catch(() => {});
    }

    free() {
        if (document.pointerLockElement) document.exitPointerLock();
    }

    any(...codes) { return codes.some(c => this.keys.has(c)); }
    get forward() { return Number(this.any('KeyW', 'ArrowUp')) - Number(this.any('KeyS', 'ArrowDown')); }
    get right() { return Number(this.any('KeyD', 'ArrowRight')) - Number(this.any('KeyA', 'ArrowLeft')); }
    get jump() { return this.any('KeyR'); }
    get ascend() { return this.any('KeyE'); }
    get descend() { return this.any('KeyQ'); }
    get sprint() { return this.any('ShiftLeft', 'ShiftRight'); }
}
