import { GAMEPAD } from './config.js';

// Standard layout: Xbox names, with PlayStation in the same places.
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

function axis(value = 0) {
    const size = Math.abs(value);
    if (size < GAMEPAD.deadZone) return 0;
    return Math.sign(value) * (size - GAMEPAD.deadZone) / (1 - GAMEPAD.deadZone);
}

// Reads the controller once per frame and feeds the same Input as the keyboard.
export class GamepadReader {
    constructor(input, menu, inventory) {
        this.input = input;
        this.menu = menu;
        this.inventory = inventory;
        this.held = [];
        this.sprint = false;
        this.repeat = 0;                // time until a held direction counts again
        this.onConnect = () => {};
        this.isFlying = () => false;
        window.addEventListener('gamepadconnected', () => this.onConnect());
        window.addEventListener('gamepaddisconnected', () => {
            this.held = [];
            input.clearPad();
            if (input.padPlaying) input.stop();
        });
    }

    current() {
        const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
        return pads.find(p => p && p.connected && p.mapping === 'standard') || pads.find(p => p && p.connected) || null;
    }

    update(dt) {
        const pad = this.current();
        if (!pad) return;
        const now = pad.buttons.map(b => b.pressed || b.value > 0.4);
        const pressed = i => now[i] && !this.held[i];
        const { input, menu } = this;

        if (!input.enabled) {
            this.menus(pad, now, pressed, dt);
            this.held = now;
            this.waitForRelease = true;     // the button that closed the menu must not also jump
            return;
        }
        if (this.waitForRelease) {
            if (now.some(Boolean)) { this.held = now; return; }
            this.waitForRelease = false;
        }

        const moveX = axis(pad.axes[0]), moveY = axis(pad.axes[1]);
        if (pressed(B.L3)) this.sprint = !this.sprint;
        if (!moveX && !moveY) this.sprint = false;

        Object.assign(input.pad, {
            right: moveX, forward: -moveY, sprint: this.sprint,
            jump: now[B.A], ascend: now[B.A], descend: now[B.B],
            use: now[B.RT], place: now[B.LT]
        });
        // Squared, so small movements allow careful aiming.
        const x = axis(pad.axes[2]), y = axis(pad.axes[3]);
        input.lookX += x * Math.abs(x) * GAMEPAD.lookSpeed * dt;
        input.lookY += y * Math.abs(y) * GAMEPAD.lookSpeed * dt;

        if (pressed(B.Y)) input.onFly();
        if (pressed(B.R3)) input.onUndo();
        if (pressed(B.X) || pressed(B.UP)) input.onWeapon(1);
        if (pressed(B.DOWN)) input.onWeapon(-1);
        if (pressed(B.RB) || pressed(B.RIGHT)) input.onScroll(1);
        if (pressed(B.LB) || pressed(B.LEFT)) input.onScroll(-1);
        // B goes down while flying; on the ground it opens the inventory.
        const inventory = pressed(B.BACK) || (pressed(B.B) && !this.isFlying());
        this.held = now;
        if (inventory) input.onInventory();
        else if (now[B.START]) input.stop();
    }

    // Menu and inventory. The stick and the D-pad both work, and holding a
    // direction keeps moving.
    menus(pad, now, pressed, dt) {
        const { input, menu, inventory } = this;
        const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
        const strong = 0.55;
        let dx = 0, dy = 0;
        if (now[B.LEFT] || (x < -strong && Math.abs(x) > Math.abs(y))) dx = -1;
        else if (now[B.RIGHT] || (x > strong && Math.abs(x) > Math.abs(y))) dx = 1;
        else if (now[B.UP] || y < -strong) dy = -1;
        else if (now[B.DOWN] || y > strong) dy = 1;
        const way = `${dx},${dy}`;
        this.repeat -= dt;
        let go = false;
        if (way !== this.way) { go = dx !== 0 || dy !== 0; this.repeat = 0.32; }
        else if ((dx || dy) && this.repeat <= 0) { go = true; this.repeat = 0.09; }
        this.way = way;

        if (inventory.open) {
            if (go) inventory.move(dx, dy);
            if (pressed(B.LB)) inventory.nextTab(-1);
            if (pressed(B.RB)) inventory.nextTab(1);
            if (pressed(B.LT)) inventory.onSlot(-1);
            if (pressed(B.RT)) inventory.onSlot(1);
            if (pressed(B.X)) inventory.take(true);
            if (pressed(B.A)) inventory.take();
            else if (pressed(B.B) || pressed(B.BACK) || pressed(B.START)) inventory.onClose();
            return;
        }
        if (go) menu.move(dx, dy);
        if (pressed(B.START)) input.playWithPad();
        else if (pressed(B.B)) menu.help(false);
        else if (pressed(B.A)) {
            if (menu.playSelected) input.playWithPad();
            else menu.choose();
        }
    }

    rumble(strength, ms) {
        const motor = this.input.padPlaying && this.current()?.vibrationActuator;
        if (!motor?.playEffect) return;
        motor.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength })?.catch?.(() => {});
    }
}
