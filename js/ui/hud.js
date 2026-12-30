const $ = id => document.getElementById(id);

export class Hud {
    constructor() {
        this.frames = 0;
        this.elapsed = 0;
        this.bunnies = -1;
    }

    frame(dt) {
        this.frames++;
        this.elapsed += dt;
        if (this.elapsed < 0.5) return;
        $('fps').innerText = Math.round(this.frames / this.elapsed);
        this.frames = this.elapsed = 0;
    }

    setHealth(health) {
        $('hp-val').innerText = health;
        $('health-bar').style.width = health + '%';
    }

    setBunnies(count) {
        if (count === this.bunnies) return;
        this.bunnies = count;
        $('bunny-count').innerText = count;
    }

    setFlying(flying) {
        $('fly-status').innerText = flying ? 'ON' : 'OFF';
        $('fly-status').style.color = flying ? '#00FF00' : 'yellow';
    }

    setBlock(label) { $('blockName').innerText = label; }

    flash(kind) {
        const overlay = $(kind === 'heal' ? 'heal-overlay' : 'damage-overlay');
        overlay.style.opacity = 1;
        setTimeout(() => { overlay.style.opacity = 0; }, kind === 'heal' ? 400 : 200);
    }
}
