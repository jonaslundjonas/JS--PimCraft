import { PHONE } from './config.js';

// From simple to beautiful. view: chunks you can see. sharp: pixels per point.
const LEVELS = PHONE ? [
    { view: 3, sharp: 0.85, shadows: false },
    { view: 3, sharp: 1.15, shadows: false },
    { view: 4, sharp: 1.15, shadows: false },
    { view: 4, sharp: 1.15, shadows: true },
    { view: 4, sharp: 1.5, shadows: true },
    { view: 5, sharp: 1.5, shadows: true },
    { view: 5, sharp: 2, shadows: true }
] : [
    { view: 4, sharp: 1, shadows: false },
    { view: 5, sharp: 1, shadows: false },
    { view: 5, sharp: 1, shadows: true },
    { view: 5, sharp: 1.25, shadows: true },
    { view: 5, sharp: 2, shadows: true },
    { view: 6, sharp: 2, shadows: true },
    { view: 7, sharp: 2, shadows: true }
];
const NORMAL = 4;               // where a new computer or phone starts

const SLOW = PHONE ? 50 : 44;   // frames per second
const FAST = 56;
const HITCH = 0.027;            // seconds: a frame this long is a visible stutter
const MANY = 0.1;               // part of the frames that stutter
const FEW = 0.04;
const PAUSED = 0.25;            // seconds; browsers slow down tabs you are not looking at
const PATIENCE = 2.5;           // seconds in a row before it gets simpler
const TRUST = 12;               // seconds without trouble before it gets better
const RETRY = 240;              // seconds of smooth play before it dares a level that was too much
const SETTLE = 4;               // seconds to load new land before it judges again
const STORE = 'pimcraft-picture';
const DAY = 24 * 3600 * 1000;

// PowerVR chips, as in the Pixel 10, often run far below their top speed.
function weakChip(renderer) {
    const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    return /powervr|img dxt/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

// Finds the best picture this computer or phone can show without stuttering,
// one level at a time, and keeps looking while you play.
export class Quality {
    constructor(renderer, sun, world) {
        Object.assign(this, { renderer, sun, world });
        if (PHONE) sun.shadow.mapSize.set(1024, 1024);
        this.top = LEVELS.length - 1;   // the highest level worth trying
        this.when = Date.now();         // when that was found out
        let level = PHONE && weakChip(renderer) ? NORMAL - 1 : NORMAL;
        try {
            const kept = JSON.parse(localStorage.getItem(STORE));
            if (kept && kept.level >= 0 && kept.level < LEVELS.length) {
                level = kept.level;
                // What was too much is tried again another day.
                if (Date.now() - kept.when < DAY && kept.top >= level && kept.top < LEVELS.length) { this.top = kept.top; this.when = kept.when; }
            }
        } catch { /* starts in the middle */ }
        this.retry = RETRY;
        this.fps = 60;                  // while playing, for the Controls page
        this.forget();
        this.set(level);
    }

    get shadows() { return LEVELS[this.level].shadows; }
    get report() { return `${Math.round(this.fps)} FPS, PICTURE LEVEL ${this.level + 1} OF ${LEVELS.length}`; }

    forget() {
        this.average = 60;
        this.hitches = 0;
        this.slowTime = this.goodTime = 0;
    }

    set(level) {
        const before = LEVELS[this.level], now = LEVELS[level];
        this.level = level;
        this.renderer.setPixelRatio(Math.min(devicePixelRatio, now.sharp));
        if (!before || before.view !== now.view) this.world.setView(now.view);
        if (before?.shadows && !now.shadows) this.clearShadows();
        this.forget();
        this.settle = SETTLE;
        try { localStorage.setItem(STORE, JSON.stringify({ level, top: this.top, when: this.when })); } catch { /* not remembered */ }
    }

    // An empty shadow picture. Taking the shadow out of the light itself would
    // make the browser build all its shaders again.
    clearShadows() {
        const { renderer, sun } = this;
        if (!sun.shadow.map) return;
        const color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
        renderer.setClearColor(0xffffff, 1);
        renderer.setRenderTarget(sun.shadow.map);
        renderer.clear();
        renderer.setRenderTarget(null);
        renderer.setClearColor(color, alpha);
    }

    // seconds: how long the last frame really took.
    frame(seconds) {
        if (seconds <= 0) return;
        if (seconds > PAUSED || document.hidden || (!PHONE && !document.hasFocus())) { this.forget(); return; }
        this.fps += (1 / seconds - this.fps) * Math.min(1, seconds * 0.5);
        if (this.capped) return;
        if (this.settle > 0) { this.settle -= seconds; return; }
        this.average += (1 / seconds - this.average) * Math.min(1, seconds * 2);
        this.hitches += ((seconds > HITCH ? 1 : 0) - this.hitches) * Math.min(1, seconds);

        const slow = this.average < SLOW || (PHONE && this.hitches > MANY);
        this.slowTime = slow ? this.slowTime + seconds : 0;
        this.goodTime = this.average > FAST && this.hitches < FEW ? this.goodTime + seconds : 0;
        if (this.slowTime > PATIENCE) this.simpler();
        else if (this.goodTime > (this.level < this.top ? TRUST : this.retry) && this.level < LEVELS.length - 1) {
            this.daring = this.level >= this.top;
            if (this.daring) this.top = this.level + 1;
            this.before = null;
            this.set(this.level + 1);
        }
    }

    simpler() {
        // Power saving holds many laptops and phones at exactly 30. A simpler
        // picture does not help then, so the better one comes back.
        const at30 = Math.abs(this.average - 30) < 1.5;
        if (at30 && this.before) {
            this.capped = true;
            this.top = this.before.top;
            this.set(this.before.level);
            return;
        }
        if (this.level === 0) { this.slowTime = 0; return; }
        // After an attempt that failed it waits longer, so it does not keep stuttering.
        if (this.daring) this.retry *= 3;
        this.daring = false;
        this.before = at30 ? { level: this.level, top: this.top } : null;
        this.top = this.level - 1;
        this.when = Date.now();
        this.set(this.level - 1);
    }
}
