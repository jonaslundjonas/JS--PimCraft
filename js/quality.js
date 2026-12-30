const SLOW = 32;                // frames per second
const PATIENCE = 4;             // seconds in a row before anything changes

// Makes the picture simpler, one step at a time, if the computer cannot keep up.
export class Quality {
    constructor(renderer, sun) {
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
        if (!this.steps.length || seconds > 1 || seconds <= 0) return;     // the page was hidden
        this.average += (1 / seconds - this.average) * Math.min(1, seconds * 2);
        this.slowTime = this.average < SLOW ? this.slowTime + seconds : 0;
        if (this.slowTime < PATIENCE) return;
        this.slowTime = 0;
        this.average = 60;
        this.steps.shift()();
    }
}
