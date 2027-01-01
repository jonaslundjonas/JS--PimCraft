import { PHONE, VIEW } from './config.js';

const SLOW = 44;                // frames per second
const PAUSED = 0.25;            // seconds; browsers slow down tabs you are not looking at
const PATIENCE = 2.5;           // seconds in a row before anything changes
const STORE = 'pimcraft-quality';

// Makes the picture simpler, one step at a time, if the computer cannot keep up.
export class Quality {
    constructor(renderer, sun, world) {
        this.shadows = true;
        const ratio = Math.min(devicePixelRatio, PHONE ? 1.5 : 2);
        renderer.setPixelRatio(ratio);
        if (PHONE) sun.shadow.mapSize.set(1024, 1024);
        const sharp = r => () => renderer.setPixelRatio(Math.min(ratio, r));
        const noShadows = () => {
            // An empty shadow picture. Taking the shadow out of the light itself
            // would make the browser build all its shaders again.
            this.shadows = false;
            if (!sun.shadow.map) return;
            const color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
            renderer.setClearColor(0xffffff, 1);
            renderer.setRenderTarget(sun.shadow.map);
            renderer.clear();
            renderer.setRenderTarget(null);
            renderer.setClearColor(color, alpha);
        };
        const nearer = () => world.setView(VIEW.distance - 1);
        this.steps = PHONE
            ? [sharp(1.15), noShadows, nearer, sharp(0.85)]
            : [sharp(1.25), sharp(1), noShadows, nearer];
        this.done = 0;
        this.slowTime = 0;
        this.average = 60;
        // It starts close to where it ended last time, so a slow phone is smooth at once.
        try { this.start = Math.min(this.steps.length, Number(localStorage.getItem(STORE)) - 1); } catch { this.start = 0; }
    }

    next() {
        this.steps[this.done++]();
        try { localStorage.setItem(STORE, this.done); } catch { /* not remembered */ }
    }

    // seconds: how long the last frame really took.
    frame(seconds) {
        while (this.done < this.start) this.next();
        if (this.done >= this.steps.length || this.capped || seconds <= 0) return;
        if (seconds > PAUSED || document.hidden || (!PHONE && !document.hasFocus())) {
            this.slowTime = 0;
            this.average = 60;
            return;
        }
        this.average += (1 / seconds - this.average) * Math.min(1, seconds * 2);
        this.slowTime = this.average < SLOW ? this.slowTime + seconds : 0;
        if (this.slowTime < PATIENCE) return;
        // Power saving holds some phones at exactly 30; then a simpler picture does not help.
        if (this.before && Math.abs(this.average - 30) < 1.5 && Math.abs(this.before - this.average) < 1.5) { this.capped = true; return; }
        this.before = this.average;
        this.slowTime = 0;
        this.average = 60;
        this.next();
    }
}
