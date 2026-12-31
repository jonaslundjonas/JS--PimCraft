// All sound is made in the browser: there are no audio files.
const STORE = 'pimcraft-audio';
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

// Slow, open chords as MIDI notes: root first.
const CHORDS = [
    [41, 57, 60, 64, 67],       // F major 9
    [45, 55, 60, 64, 71],       // A minor 9
    [36, 55, 59, 62, 64],       // C major 9
    [40, 55, 59, 62, 66],       // E minor 9
    [38, 53, 57, 60, 64],       // D minor 9
    [43, 57, 59, 62, 64]        // G 6/9
];
const CHORD_SECONDS = 15;
const BELLS = [72, 74, 76, 79, 81, 84, 86, 88];

// Each effect gets (synth, volume). tone() and noise() are described below.
const EFFECTS = {
    mine: (s, v, pitch = 1) => { s.noise(0.09, 900 * pitch, 0.5 * v); s.tone('square', 170 * pitch, 70 * pitch, 0.07, 0.12 * v); },
    place: (s, v) => { s.tone('sine', 190, 120, 0.09, 0.4 * v); s.noise(0.04, 1500, 0.2 * v); },
    swing: (s, v) => s.noise(0.12, 1800, 0.12 * v, 500),
    hit: (s, v) => { s.tone('square', 320, 110, 0.1, 0.2 * v); s.noise(0.06, 2400, 0.3 * v); },
    kill: (s, v) => { s.tone('triangle', 520, 90, 0.28, 0.35 * v); s.noise(0.15, 1200, 0.2 * v); },
    smash: (s, v) => { s.tone('sine', 120, 38, 0.35, 0.8 * v); s.noise(0.2, 500, 0.5 * v); },
    shoot: (s, v) => { s.tone('triangle', 260, 760, 0.09, 0.3 * v); s.noise(0.05, 3000, 0.15 * v); },
    throw: (s, v) => s.tone('sine', 300, 520, 0.16, 0.25 * v),
    explode: (s, v) => {
        s.tone('sine', 110, 28, 0.7, 0.9 * v);
        s.noise(0.7, 900, 0.8 * v, 90);
        for (let i = 0; i < 7; i++) s.noise(0.03, 3500, 0.25 * v, 3500, 0.15 + Math.random() * 0.5);
    },
    fuse: (s, v) => s.noise(0.9, 4200, 0.22 * v, 6000),
    blast: (s, v) => {
        s.tone('sine', 85, 20, 1.3, v);
        s.noise(1.4, 1100, 0.95 * v, 50);
        s.noise(0.12, 4000, 0.6 * v, 800);
    },
    hook: (s, v) => { s.tone('square', 500, 900, 0.07, 0.12 * v); s.noise(0.25, 2600, 0.2 * v, 900); },
    magic: (s, v) => [76, 83, 88].forEach((n, i) => s.tone('sine', NOTE(n), NOTE(n), 0.16, 0.12 * v, i * 0.04)),
    fire: (s, v) => s.noise(0.35, 500, 0.4 * v, 1600),
    jump: (s, v) => s.tone('sine', 210, 340, 0.1, 0.12 * v),
    land: (s, v) => s.noise(0.08, 350, 0.3 * v),
    step: (s, v) => s.noise(0.045, 500 + Math.random() * 300, 0.1 * v),
    door: (s, v) => { s.tone('square', 130, 95, 0.09, 0.12 * v); s.noise(0.12, 700, 0.35 * v, 300); s.noise(0.05, 1400, 0.3 * v, 1400, 0.12); },
    splash: (s, v) => { s.noise(0.4, 2400, 0.4 * v, 500); s.tone('sine', 300, 120, 0.2, 0.15 * v); },
    sizzle: (s, v) => s.noise(0.7, 5000, 0.25 * v, 2500),
    chop: (s, v) => { for (let i = 0; i < 4; i++) { s.noise(0.08, 900 - i * 120, 0.45 * v, 400, i * 0.07); s.tone('square', 150 - i * 18, 70, 0.08, 0.14 * v, i * 0.07); } },
    bounce: (s, v) => s.tone('sine', 140, 560, 0.28, 0.35 * v),
    hurt: (s, v) => { s.tone('sawtooth', 240, 90, 0.22, 0.22 * v); s.noise(0.1, 800, 0.2 * v); },
    heal: (s, v) => [72, 76, 79].forEach((n, i) => s.tone('sine', NOTE(n), NOTE(n), 0.22, 0.2 * v, i * 0.07)),
    boost: (s, v) => [67, 72, 76, 84].forEach((n, i) => s.tone('triangle', NOTE(n), NOTE(n), 0.2, 0.2 * v, i * 0.06)),
    king: (s, v) => { s.tone('sawtooth', 90, 45, 1.3, 0.35 * v); [45, 52, 57].forEach((n, i) => s.tone('square', NOTE(n), NOTE(n), 0.35, 0.1 * v, i * 0.3)); },
    victory: (s, v) => [60, 64, 67, 72, 76, 79].forEach((n, i) => s.tone('triangle', NOTE(n), NOTE(n), 0.4, 0.22 * v, i * 0.11)),
    dead: (s, v) => [64, 60, 57, 52].forEach((n, i) => s.tone('triangle', NOTE(n), NOTE(n - 1), 0.4, 0.25 * v, i * 0.18)),
    select: (s, v) => s.tone('sine', 620, 620, 0.03, 0.08 * v)
};

export class Audio {
    constructor() {
        this.sound = true;
        this.music = true;
        this.musicVolume = 0.5;         // 0..1
        this.soundVolume = 0.6;
        this.context = null;
        this.nextChord = 0;
        this.nextBell = 0;
        this.chord = 0;
        this.ear = null;                // where the player is, for distance
        this.onChange = () => {};
        try {
            const saved = JSON.parse(localStorage.getItem(STORE)) || {};
            if (saved.sound === false) this.sound = false;
            if (saved.music === false) this.music = false;
            for (const key of ['musicVolume', 'soundVolume']) {
                if (saved[key] >= 0 && saved[key] <= 1) this[key] = saved[key];
            }
        } catch { /* storage can be blocked: then both start on */ }

        // Browsers only allow sound after a click or a key press.
        for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, () => this.start());
        document.addEventListener('visibilitychange', () => {
            if (!this.context) return;
            if (document.hidden) this.context.suspend(); else this.context.resume();
        });
    }

    start() {
        if (!this.context) this.build();
        if (this.context && this.context.state === 'suspended' && !document.hidden) this.context.resume().catch(() => {});
    }

    build() {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        const c = this.context = new Context();
        const limiter = c.createDynamicsCompressor();
        limiter.connect(c.destination);

        this.effects = c.createGain();
        this.effects.gain.value = this.sound ? this.soundVolume : 0;
        this.effects.connect(limiter);

        this.musicOut = c.createGain();
        this.musicOut.gain.value = 0;
        this.musicOut.connect(limiter);
        this.warmth = c.createBiquadFilter();
        this.warmth.type = 'lowpass';
        this.warmth.frequency.value = 900;
        this.reverb = c.createConvolver();
        this.reverb.buffer = this.space(5);
        const wet = c.createGain();
        wet.gain.value = 0.9;
        this.warmth.connect(this.musicOut);
        this.warmth.connect(this.reverb);
        this.reverb.connect(wet).connect(this.musicOut);

        this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const data = this.hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

        this.wind();
        this.fadeMusic();
        this.compose();
        setInterval(() => this.compose(), 1000);
    }

    // --- On and off ---
    toggleSound() {
        this.sound = !this.sound;
        if (this.sound && this.soundVolume === 0) this.soundVolume = 0.6;
        this.start();
        this.fadeSound();
        this.store();
    }

    // Moving a slider away from zero also switches it on, and to zero switches it off.
    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        this.music = this.musicVolume > 0;
        this.start();
        this.fadeMusic(0.1);
        this.store();
    }

    setSoundVolume(volume) {
        this.soundVolume = Math.max(0, Math.min(1, volume));
        this.sound = this.soundVolume > 0;
        this.start();
        this.fadeSound();
        this.store();
    }

    fadeSound() {
        if (this.context) this.effects.gain.setTargetAtTime(this.sound ? this.soundVolume : 0, this.context.currentTime, 0.02);
    }

    toggleMusic() {
        this.music = !this.music;
        if (this.music && this.musicVolume === 0) this.musicVolume = 0.5;
        this.start();
        this.fadeMusic();
        this.store();
    }

    fadeMusic(seconds = this.music ? 1.5 : 0.3) {
        if (this.context) this.musicOut.gain.setTargetAtTime(this.music ? this.musicVolume : 0, this.context.currentTime, seconds);
    }

    store() {
        try { localStorage.setItem(STORE, JSON.stringify({
            sound: this.sound, music: this.music, soundVolume: this.soundVolume, musicVolume: this.musicVolume
        })); } catch { /* not saved */ }
        this.onChange();
    }

    // --- Effects ---
    // at: where it happens. Further away is quieter; nothing is heard past 40 blocks.
    play(name, at = null, detail = undefined) {
        if (!this.sound || !this.context || this.context.state !== 'running') return;
        let volume = 1;
        if (at && this.ear) {
            volume = 1 - Math.hypot(at.x - this.ear.x, at.y - this.ear.y, at.z - this.ear.z) / 40;
            if (volume <= 0) return;
            volume *= volume;
        }
        EFFECTS[name](this, volume, detail);
    }

    // A note that slides from one pitch to another.
    tone(type, from, to, seconds, volume, delay = 0) {
        const c = this.context, t = c.currentTime + delay;
        const osc = c.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + seconds);
        osc.connect(this.envelope(volume, seconds, t));
        osc.start(t);
        osc.stop(t + seconds + 0.02);
    }

    // Filtered noise: thuds, whooshes and crackles.
    noise(seconds, from, volume, to = from, delay = 0) {
        const c = this.context, t = c.currentTime + delay;
        const source = c.createBufferSource();
        source.buffer = this.hiss;
        source.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(from, t);
        filter.frequency.exponentialRampToValueAtTime(to, t + seconds);
        source.connect(filter).connect(this.envelope(volume, seconds, t));
        source.start(t, Math.random() * 0.9);
        source.stop(t + seconds + 0.02);
    }

    envelope(volume, seconds, t) {
        const gain = this.context.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
        gain.connect(this.effects);
        return gain;
    }

    // --- Ambient music: never the same twice ---
    compose() {
        const c = this.context;
        if (!this.music || c.state !== 'running') return;
        const now = c.currentTime;
        if (this.nextChord < now + 1.5) {
            const t = Math.max(now, this.nextChord);
            // Step to a different chord each time.
            this.chord = (this.chord + 1 + Math.floor(Math.random() * (CHORDS.length - 1))) % CHORDS.length;
            CHORDS[this.chord].forEach((n, i) => this.pad(NOTE(n), t + i * 0.7, i === 0 ? 0.11 : 0.05));
            this.nextChord = t + CHORD_SECONDS;
        }
        if (this.nextBell < now) {
            this.bell(NOTE(BELLS[Math.floor(Math.random() * BELLS.length)]), now + Math.random());
            this.nextBell = now + 3 + Math.random() * 8;
        }
    }

    pad(frequency, t, volume) {
        const c = this.context;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + 6);
        gain.gain.setValueAtTime(volume, t + CHORD_SECONDS - 4);
        gain.gain.linearRampToValueAtTime(0, t + CHORD_SECONDS + 6);
        gain.connect(this.warmth);
        for (const detune of [-5, 5]) {
            const osc = c.createOscillator();
            osc.type = 'triangle';
            osc.frequency.value = frequency;
            osc.detune.value = detune;
            osc.connect(gain);
            osc.start(t);
            osc.stop(t + CHORD_SECONDS + 6.1);
        }
    }

    bell(frequency, t) {
        const c = this.context;
        const gain = c.createGain();
        const volume = 0.02 + Math.random() * 0.03;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 4);
        gain.connect(this.reverb);
        const osc = c.createOscillator();
        osc.frequency.value = frequency;
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 4.1);
    }

    // A soft wind that slowly rises and falls.
    wind() {
        const c = this.context;
        const source = c.createBufferSource();
        source.buffer = this.space(8, false);
        source.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 380;
        filter.Q.value = 0.8;
        const gain = c.createGain();
        gain.gain.value = 0.018;
        const swell = c.createOscillator();
        swell.frequency.value = 0.06;
        const depth = c.createGain();
        depth.gain.value = 0.012;
        swell.connect(depth).connect(gain.gain);
        source.connect(filter).connect(gain).connect(this.musicOut);
        source.start();
        swell.start();
    }

    // Stereo noise; fading makes it the echo of a very large room.
    space(seconds, fading = true) {
        const c = this.context;
        const buffer = c.createBuffer(2, Math.floor(c.sampleRate * seconds), c.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            for (let i = 0; i < data.length; i++) {
                data[i] = (Math.random() * 2 - 1) * (fading ? Math.pow(1 - i / data.length, 3) : 1);
            }
        }
        return buffer;
    }

    // Called every frame: the music gets darker as you dig down.
    update(eye, darkness) {
        this.ear = eye;
        if (!this.context || Math.abs(darkness - (this.depth || 0)) < 0.05) return;
        this.depth = darkness;
        this.warmth.frequency.setTargetAtTime(900 - 600 * darkness, this.context.currentTime, 1);
    }
}
