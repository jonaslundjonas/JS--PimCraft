// A small sound workshop. Every method adds a layer to one piece of audio.
// It is plain arithmetic on samples, so a sound is made once and then played
// as often as needed. Times are in seconds, levels around 0..1.
export const RATE = 44100;
const TAU = Math.PI * 2;
const rnd = (a = 1, b = -a) => b + Math.random() * (a - b);

// Reads a value from a list of points spread evenly over 0..1.
function along(points, t) {
    if (typeof points === 'number') return points;
    if (points.length === 1) return points[0];
    const p = Math.max(0, Math.min(1, t)) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(p));
    return points[i] + (points[i + 1] - points[i]) * (p - i);
}

export class Sound {
    constructor(seconds) {
        this.data = new Float32Array(Math.ceil(seconds * RATE));
    }

    each(start, seconds, sample) {
        const from = Math.floor(start * RATE), count = Math.min(this.data.length - from, Math.floor(seconds * RATE));
        for (let i = 0; i < count; i++) this.data[from + i] += sample(i / RATE, i / count);
        return this;
    }

    // Something that is struck rings in several tones at once, the high ones
    // fading first. This is what makes wood sound like wood and glass like glass.
    // modes: [frequency, seconds to fade, level]
    struck(modes, { at = 0, level = 1, bend = 0, vary = 0.03 } = {}) {
        for (const [frequency, fade, amount] of modes) {
            const f = frequency * (1 + rnd(vary)), decay = 6.9 / fade, first = rnd(0.4);
            let phase = first;
            this.each(at, fade * 1.1, t => {
                phase += TAU * f * (1 + bend * Math.exp(-t * 40)) / RATE;
                return Math.sin(phase) * Math.exp(-decay * t) * amount * level * Math.min(1, t * 1500);
            });
        }
        return this;
    }

    // Noise through a filter that can move. type: low, band or high.
    noise({ at = 0, seconds, level = 1, type = 'low', from, to = from, narrow = 0.7, attack = 0.002, curve = 2, grain = 0 }) {
        let low = 0, band = 0, hold = 0;
        const damp = 1 / narrow;
        return this.each(at, seconds, (t, p) => {
            const f = Math.min(0.9, 2 * Math.sin(Math.PI * Math.min(RATE / 6, from * Math.pow(to / from, p)) / RATE));
            // grain: crackling, by only letting some of the noise through.
            if (grain) { if (Math.random() < grain) hold = rnd(1); else hold *= 0.86; }
            const input = grain ? hold : rnd(1);
            low += f * band;
            const high = input - low - Math.min(damp, 1.9) * band;
            band += f * high;
            const out = type === 'low' ? low : type === 'band' ? band : high;
            return out * level * Math.min(1, t / attack) * Math.pow(1 - p, curve);
        });
    }

    // A tone whose pitch follows a line of points.
    tone({ at = 0, seconds, level = 1, pitch, wave = 'sine', attack = 0.005, curve = 1.5, vibrato = 0, speed = 6, drive = 0 }) {
        let phase = 0;
        return this.each(at, seconds, (t, p) => {
            phase += along(pitch, p) * (1 + vibrato * Math.sin(TAU * speed * t)) / RATE;
            const c = phase % 1;
            let v = wave === 'sine' ? Math.sin(TAU * c) : wave === 'triangle' ? 1 - 4 * Math.abs(c - 0.5)
                : wave === 'soft' ? Math.sin(TAU * c) + Math.sin(TAU * 2 * c) * 0.35 + Math.sin(TAU * 3 * c) * 0.12 : 2 * c - 1;
            if (drive) v = Math.tanh(v * (1 + drive)) / Math.tanh(1 + drive);
            return v * level * Math.min(1, t / attack) * Math.pow(1 - p, curve);
        });
    }

    // A metallic or bell-like tone.
    bell({ at = 0, seconds, level = 1, pitch, ratio = 2.76, depth = 3 }) {
        return this.each(at, seconds, (t, p) => {
            const fade = Math.exp(-5 * p);
            return Math.sin(TAU * pitch * t + Math.sin(TAU * pitch * ratio * t) * depth * fade) * fade * level * Math.min(1, t * 700) * (1 - p);
        });
    }

    // An animal's voice: vocal cords, then a throat and mouth that change shape.
    // mouth: a list of [low, middle, high] resonances over time.
    voice({ at = 0, seconds, level = 1, pitch, mouth, breath = 0.08, rough = 0, vibrato = 0, speed = 6, shape = [0, 1, 0.9, 0.7, 0], tremble = 0 }) {
        let phase = 0, wobble = 0;
        const filters = [0, 1, 2].map(() => ({ low: 0, band: 0 }));
        const lines = [0, 1, 2].map(k => mouth.map(m => m[k]));
        return this.each(at, seconds, (t, p) => {
            wobble += (rnd(1) - wobble) * 0.02;
            const f = along(pitch, p) * (1 + vibrato * Math.sin(TAU * speed * t) + rough * wobble * 6);
            phase += f / RATE;
            const c = phase % 1;
            const cords = (c < 0.6 ? Math.sin(Math.PI * c / 0.6) : -0.6 * Math.sin(Math.PI * (c - 0.6) / 0.4)) + rnd(1) * breath;
            let out = 0;
            for (let k = 0; k < 3; k++) {
                const g = 2 * Math.sin(Math.PI * Math.min(RATE / 7, along(lines[k], p)) / RATE), s = filters[k];
                s.low += g * s.band;
                s.band += g * (cords - s.low - 0.16 * s.band);
                out += s.band * [1, 0.7, 0.35][k];
            }
            return out * 0.45 * level * along(shape, p) * (1 - tremble * (0.5 + 0.5 * Math.sin(TAU * speed * t)));
        });
    }

    // Bubbles: short tones that rise as they come up.
    bubbles({ at = 0, seconds, count, level = 1, from = 400, to = 1400 }) {
        for (let i = 0; i < count; i++) {
            const f = rnd(from, to), long = rnd(0.03, 0.09);
            this.tone({ at: at + Math.random() * seconds, seconds: long, level: level * rnd(0.4, 1), pitch: [f, f * rnd(1.4, 2.2)], curve: 1 });
        }
        return this;
    }

    // Presses the loud parts together: more punch, less peak.
    press(amount) {
        const k = Math.tanh(amount);
        for (let i = 0; i < this.data.length; i++) this.data[i] = Math.tanh(this.data[i] * amount) / k;
        return this;
    }

    // Sets the loudest point, and makes sure the end is silent.
    finish(peak = 0.9) {
        const { data } = this;
        let top = 0, middle = 0;
        for (const v of data) middle += v;
        middle /= data.length;
        for (let i = 0; i < data.length; i++) { data[i] -= middle; top = Math.max(top, Math.abs(data[i])); }
        const gain = top > 0 ? peak / top : 0, tail = Math.min(data.length, 400);
        for (let i = 0; i < data.length; i++) data[i] *= gain * Math.min(1, (data.length - i) / tail) * Math.min(1, i / 60);
        return data;
    }
}
export { rnd };
