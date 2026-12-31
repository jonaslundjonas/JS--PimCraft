import { PHONE } from './config.js';

const SLOW = 24;                // frames per second; power saving often limits to 30
const PAUSED = 0.25;            // seconds; browsers slow down tabs you are not looking at
const PATIENCE = 4;             // seconds in a row before anything changes

// Makes the picture simpler, one step at a time, if the computer cannot keep up.
export class Quality {
    constructor(renderer, sun) {
        if (PHONE) {
            renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
            sun.shadow.mapSize.set(1536, 1536);
        }
        this.steps = [
            () => renderer.setPixelRatio(1),
            () => {
                sun.shadow.mapSize.set(1024, 1024);
                if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
            },
            () => { sun.castShadow = false; }
        ];
        this.slowTime = 0;
        this.average = 60;
    }

    // seconds: how long the last frame really took.
    frame(seconds) {
        if (!this.steps.length || seconds <= 0) return;
        if (seconds > PAUSED || document.hidden || (!PHONE && !document.hasFocus())) {
            this.slowTime = 0;
            this.average = 60;
            return;
        }
        this.average += (1 / seconds - this.average) * Math.min(1, seconds * 2);
        this.slowTime = this.average < SLOW ? this.slowTime + seconds : 0;
        if (this.slowTime < PATIENCE) return;
        this.slowTime = 0;
        this.average = 60;
        this.steps.shift()();
    }
}
