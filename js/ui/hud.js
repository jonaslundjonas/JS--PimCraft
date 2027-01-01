import { drawIcon, drawToolIcon } from './icons.js';

const $ = id => document.getElementById(id);

export class Hud {
    constructor() {
        this.frames = 0;
        this.elapsed = 0;
        this.shown = {};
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
        $('health-bar').style.width = Math.min(100, health) + '%';
        $('health-bar').style.backgroundColor = health > 100 ? '#ffb52e' : '';     // bonus energy
    }

    // Only touches the page when the text really changed.
    text(id, value) {
        if (this.shown[id] === value) return;
        this.shown[id] = value;
        $(id).innerText = value;
    }

    setBunnies(count, untilKing) {
        this.text('bunny-count', count);
        this.text('king-count', untilKing);
    }

    setWeapon(tool) {
        this.text('weaponName', tool.label);
        $('tool-slot').replaceChildren(drawToolIcon(tool));
        $('touch-use').replaceChildren(drawToolIcon(tool));
    }

    setLand(name) { this.text('land-name', name); }

    setMode(build) {
        document.body.classList.toggle('build', build);
        this.text('mode-name', build ? 'Build' : 'Adventure');
    }

    setDifficulty(label) { this.text('difficulty-name', label); }

    setBoosts(boosts) {
        this.text('boosts', Object.entries(boosts).filter(([, s]) => s > 0)
            .map(([name, s]) => `${name.toUpperCase()} ${Math.ceil(s)}`).join('\n'));
    }

    setBoss(boss, name) {
        if (boss) this.text('boss-name', name);
        const width = boss ? Math.max(0, Math.round(boss.health / boss.maxHealth * 100)) : -1;
        if (width === this.shown.boss) return;
        this.shown.boss = width;
        $('boss').style.display = boss ? 'block' : 'none';
        if (boss) $('boss-bar').style.width = width + '%';
    }

    // The name of what you just chose, above the hotbar.
    showName(name, help = '') {
        const label = $('item-name');
        label.innerText = name;
        if (help) {
            const small = document.createElement('small');
            small.innerText = help;
            label.append(small);
        }
        label.style.opacity = 1;
        clearTimeout(this.nameTimer);
        this.nameTimer = setTimeout(() => { label.style.opacity = 0; }, help ? 3200 : 1800);
    }

    toast(message) {
        $('toast').innerText = message;
        $('toast').style.opacity = 1;
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => { $('toast').style.opacity = 0; }, 1800);
    }

    setFlying(flying) {
        document.body.classList.toggle('flying', flying);
        $('fly-status').innerText = flying ? 'ON' : 'OFF';
        $('fly-status').style.color = flying ? '#00FF00' : 'yellow';
    }

    setBlock(block, textures) {
        $('blockName').innerText = block.label;
        $('touch-place').replaceChildren(drawIcon(block, textures));
    }

    flash(kind) {
        const overlay = $(kind === 'heal' ? 'heal-overlay' : 'damage-overlay');
        overlay.style.opacity = 1;
        setTimeout(() => { overlay.style.opacity = 0; }, kind === 'heal' ? 400 : 200);
    }
}
