import { MOUSE_SENSITIVITY, PHONE } from './config.js';

const PAD_IDLE = { right: 0, forward: 0, sprint: false, jump: false, ascend: false, descend: false, use: false, place: false };

const FINGER_IDLE = { right: 0, forward: 0, sprint: false, up: false, down: false, use: false, place: false };

// Keyboard, mouse, controller and touch state. The rest of the game only reads from here.
export class Input {
    constructor() {
        this.locked = false;            // the mouse is captured
        this.padPlaying = false;        // playing with a controller or fingers, no mouse needed
        this.touch = PHONE;             // the last thing used was a finger
        document.body.classList.toggle('touch', this.touch);
        this.keys = new Set();
        this.pad = { ...PAD_IDLE };
        this.finger = { ...FINGER_IDLE };
        this.onRelease = () => {};      // everything was let go
        this.mouseUse = false;
        this.mousePlace = false;
        this.lookX = 0;
        this.lookY = 0;
        this.onFly = () => {};
        this.onSelect = () => {};       // (index)
        this.onScroll = () => {};       // (+1 | -1)
        this.onWeapon = () => {};       // (+1 | -1)
        this.onAudio = () => {};        // ('music' | 'sound' | 'track' | 'louder' | 'softer')
        this.onInventory = () => {};
        this.onGuide = () => {};
        this.onEscape = () => {};       // while not playing
        this.onInventoryKey = () => false;  // (event), true when the inventory used it
        this.onMenuKey = () => false;       // (event), true when the menu used it
        this.onRefused = () => {};      // the browser would not give the mouse
        this.onUndo = () => {};
        this.onPick = () => {};         // copy the block you point at
        this.onPlaying = () => {};      // (playing)

        document.addEventListener('pointerdown', e => {
            this.touch = e.pointerType !== 'mouse';
            document.body.classList.toggle('touch', this.touch);
        }, true);
        document.addEventListener('keydown', e => this.keyDown(e));
        document.addEventListener('keyup', e => this.keys.delete(e.code));
        document.addEventListener('mousemove', e => {
            if (!this.locked) return;
            this.lookX += (e.movementX || 0) * MOUSE_SENSITIVITY;
            this.lookY += (e.movementY || 0) * MOUSE_SENSITIVITY;
        });
        document.addEventListener('mousedown', e => {
            if (!this.enabled) return;
            if (!this.locked) { if (!this.touch) this.capture(); return; }
            if (e.button === 0) this.mouseUse = this.clickUse = true;
            if (e.button === 2) this.mousePlace = this.clickPlace = true;
            if (e.button === 1) { e.preventDefault(); this.onPick(); }
        });
        document.addEventListener('mouseup', e => {
            if (e.button === 0) this.mouseUse = false;
            if (e.button === 2) this.mousePlace = false;
        });
        document.addEventListener('wheel', e => {
            if (this.enabled && e.deltaY !== 0) this.onScroll(e.deltaY > 0 ? 1 : -1);
        });
        document.addEventListener('contextmenu', e => e.preventDefault());
        document.addEventListener('pointerlockchange', () => {
            const locked = document.pointerLockElement === document.body;
            if (locked === this.locked) return;
            this.locked = locked;
            this.padPlaying = false;
            this.changed();
        });
        window.addEventListener('blur', () => {
            this.release();
            if (this.padPlaying && !this.touch) this.stop();
        });
        // A phone call, another app or another tab: the game waits.
        document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop(); });
    }

    get enabled() { return this.locked || this.padPlaying; }

    keyDown(e) {
        const menuKey = !this.enabled && !e.metaKey && !e.ctrlKey && !e.altKey;
        if (e.repeat && !this.enabled && this.onInventoryKey(e)) { e.preventDefault(); return; }
        if (menuKey && this.onMenuKey(e)) { e.preventDefault(); return; }
        if (!e.repeat && !e.metaKey && !e.ctrlKey) {        // these work in the menu too
            if (!this.enabled && e.code !== 'KeyB' && this.onInventoryKey(e)) { e.preventDefault(); return; }
            if (e.code === 'KeyH') { this.onGuide(); return; }
            if (e.code === 'KeyM') this.onAudio('music');
            if (e.code === 'KeyN') this.onAudio('sound');
            if (e.code === 'KeyK') this.onAudio('track');
            if (e.code === 'Period') this.onAudio('louder');
            if (e.code === 'Comma') this.onAudio('softer');
            if (e.code === 'KeyB') { this.onInventory(); return; }
        }
        if (!this.enabled) {
            if (e.code === 'Escape') this.onEscape();
            return;
        }
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        if (e.code === 'Escape' && this.padPlaying) this.stop();
        this.keys.add(e.code);
        if (e.code === 'KeyU') this.onUndo();       // hold to undo more
        if (e.repeat) return;
        if (e.code === 'KeyF') this.onFly();
        if (e.code === 'KeyX') this.onWeapon(1);
        if (e.code === 'KeyZ') this.onWeapon(-1);
        if (e.key >= '1' && e.key <= '9') this.onSelect(Number(e.key) - 1);
    }

    // Let go of everything, so nothing sticks when the game loses focus.
    release() {
        this.keys.clear();
        this.mouseUse = this.mousePlace = this.clickUse = this.clickPlace = false;
        this.lookX = this.lookY = 0;
        this.clearPad();
        Object.assign(this.finger, FINGER_IDLE);
        this.onRelease();
    }

    clearPad() { Object.assign(this.pad, PAD_IDLE); }

    changed() {
        this.captureTurn = (this.captureTurn || 0) + 1;     // no longer waiting for the mouse
        this.release();
        this.onPlaying(this.enabled);
    }

    // Browsers refuse a new capture for about a second after Esc, so it keeps
    // asking for a moment instead of ignoring the click.
    capture() {
        if (!document.body.requestPointerLock) { this.playWithPad(); return; }     // phones have no mouse
        const turn = this.captureTurn = (this.captureTurn || 0) + 1;
        const until = performance.now() + 2500;
        const again = () => {
            if (turn !== this.captureTurn || this.enabled) return;
            if (performance.now() > until || !document.hasFocus()) { this.onRefused(); return; }
            setTimeout(ask, 150);
        };
        const ask = () => {
            if (turn !== this.captureTurn || this.enabled) return;
            const request = document.body.requestPointerLock();
            if (request && request.catch) request.catch(again);
        };
        ask();
    }

    // Browsers do not let a controller capture the mouse, so it plays without.
    // The same goes for fingers.
    playWithPad() {
        if (this.enabled) return;
        this.padPlaying = true;
        this.changed();
    }

    stop() {
        if (this.locked) { document.exitPointerLock(); return; }
        if (!this.padPlaying) return;
        this.padPlaying = false;
        this.changed();
    }

    // A quick click counts even if the button was released before this frame.
    takeUse() { const v = this.mouseUse || this.clickUse || this.pad.use || this.finger.use; this.clickUse = false; return v; }
    takePlace() { const v = this.mousePlace || this.clickPlace || this.pad.place || this.finger.place; this.clickPlace = false; return v; }

    any(...codes) { return codes.some(c => this.keys.has(c)); }
    get forward() { return Number(this.any('KeyW', 'ArrowUp')) - Number(this.any('KeyS', 'ArrowDown')) + this.pad.forward + this.finger.forward; }
    get right() { return Number(this.any('KeyD', 'ArrowRight')) - Number(this.any('KeyA', 'ArrowLeft')) + this.pad.right + this.finger.right; }
    get jump() { return this.any('KeyR') || this.pad.jump || this.finger.up; }
    get ascend() { return this.any('KeyE') || this.pad.ascend || this.finger.up; }
    get descend() { return this.any('KeyQ') || this.pad.descend || this.finger.down; }
    get sprint() { return this.any('ShiftLeft', 'ShiftRight') || this.pad.sprint || this.finger.sprint; }
}
