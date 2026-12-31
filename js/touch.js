const $ = id => document.getElementById(id);

const STICK = 52;               // pixels from the middle to full speed
const SPRINT = 1.5;             // pull the stick this much further to run
const LOOK = 0.0055;            // radians for each pixel your finger moves

// Playing with your fingers. The left side of the screen is a stick that
// appears under your thumb, the rest turns the view, and buttons do the rest.
export class TouchControls {
    constructor(input) {
        this.input = input;
        this.stick = null;              // { id, x, y }
        this.looks = new Map();         // finger -> last position
        const layer = $('touch');
        layer.addEventListener('pointerdown', e => {
            e.preventDefault();
            layer.setPointerCapture(e.pointerId);
            if (!this.stick && e.clientX < innerWidth * 0.42) this.grab(e);
            else this.looks.set(e.pointerId, [e.clientX, e.clientY]);
        });
        layer.addEventListener('pointermove', e => {
            if (this.stick && this.stick.id === e.pointerId) this.pull(e); else this.look(e);
        });
        for (const end of ['pointerup', 'pointercancel']) layer.addEventListener(end, e => this.lift(e));

        // While a finger holds one of these it can also aim.
        this.hold('touch-use', 'use', () => { input.clickUse = true; });
        this.hold('touch-place', 'place', () => { input.clickPlace = true; });
        this.hold('touch-jump', 'up');
        this.hold('touch-down', 'down');
        this.press('touch-pause', () => input.stop());
        this.press('touch-bag', () => input.onInventory());
        this.press('touch-fly', () => input.onFly());
        this.press('touch-undo', () => input.onUndo());
        input.onRelease = () => this.reset();
        // Two fingers must never zoom the page.
        document.addEventListener('gesturestart', e => e.preventDefault());
    }

    grab(e) {
        this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
        $('stick').style.left = `${e.clientX}px`;
        $('stick').style.top = `${e.clientY}px`;
        $('stick').classList.add('held');
        this.pull(e);
    }

    pull(e) {
        const x = (e.clientX - this.stick.x) / STICK, y = (e.clientY - this.stick.y) / STICK;
        const far = Math.hypot(x, y), over = Math.max(1, far);
        const { finger } = this.input;
        finger.right = far < 0.12 ? 0 : x / over;
        finger.forward = far < 0.12 ? 0 : -y / over;
        finger.sprint = far > SPRINT;
        $('stick').classList.toggle('sprint', finger.sprint);
        $('stick-knob').style.transform = `translate(${x / over * STICK}px, ${y / over * STICK}px)`;
    }

    look(e) {
        const last = this.looks.get(e.pointerId);
        if (!last) return;
        this.input.lookX += (e.clientX - last[0]) * LOOK;
        this.input.lookY += (e.clientY - last[1]) * LOOK;
        last[0] = e.clientX;
        last[1] = e.clientY;
    }

    lift(e) {
        this.looks.delete(e.pointerId);
        if (this.stick && this.stick.id === e.pointerId) this.dropStick();
    }

    dropStick() {
        this.stick = null;
        Object.assign(this.input.finger, { right: 0, forward: 0, sprint: false });
        $('stick').classList.remove('held', 'sprint');
        $('stick').style.left = $('stick').style.top = '';
        $('stick-knob').style.transform = '';
    }

    hold(id, name, onDown = () => {}) {
        const button = $(id);
        button.addEventListener('pointerdown', e => {
            e.preventDefault();
            button.setPointerCapture(e.pointerId);
            button.classList.add('held');
            this.looks.set(e.pointerId, [e.clientX, e.clientY]);
            this.input.finger[name] = true;
            onDown();
        });
        button.addEventListener('pointermove', e => this.look(e));
        for (const end of ['pointerup', 'pointercancel']) button.addEventListener(end, e => {
            this.looks.delete(e.pointerId);
            button.classList.remove('held');
            this.input.finger[name] = false;
        });
    }

    press(id, action) {
        $(id).addEventListener('click', () => { if (this.input.enabled) action(); });
    }

    // Let go of everything, for example when the game pauses.
    reset() {
        this.looks.clear();
        this.dropStick();
        document.querySelectorAll('.touch-btn.held').forEach(b => b.classList.remove('held'));
    }
}

// The whole screen, lying down. Not every phone allows it, and then it stays as it is.
export async function fillScreen() {
    const page = document.documentElement;
    try {
        if (!document.fullscreenElement && page.requestFullscreen) await page.requestFullscreen({ navigationUI: 'hide' });
        await screen.orientation?.lock?.('landscape');
    } catch { /* stays as it is */ }
}
