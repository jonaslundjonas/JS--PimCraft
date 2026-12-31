import { SHUFFLE_SECONDS, TRACKS, TRACK_NAMES } from './tracks.js';

// All sound is made in the browser: there are no audio files.
const STORE = 'pimcraft-audio';
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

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
    // Animals.
    cow: (s, v) => { s.tone('sawtooth', 130, 165, 0.35, 0.07 * v); s.tone('sawtooth', 165, 105, 0.7, 0.08 * v, 0.3); },
    pig: (s, v) => { for (let i = 0; i < 2; i++) { s.tone('sawtooth', 210, 120, 0.12, 0.07 * v, i * 0.17); s.noise(0.1, 700, 0.12 * v, 400, i * 0.17); } },
    sheep: (s, v) => { for (let i = 0; i < 6; i++) s.tone('square', 330 - i * 6, 300 - i * 6, 0.075, 0.045 * v, i * 0.075); },
    chicken: (s, v) => [0, 0.13, 0.24, 0.42].forEach((t, i) => s.tone('square', i === 3 ? 620 : 480, i === 3 ? 820 : 400, i === 3 ? 0.2 : 0.06, 0.05 * v, t)),
    rabbit: (s, v) => s.tone('sine', 1100, 1500, 0.07, 0.07 * v),
    llama: (s, v) => { s.tone('triangle', 260, 420, 0.25, 0.12 * v); s.tone('triangle', 420, 220, 0.45, 0.12 * v, 0.24); },
    fish: (s, v) => s.noise(0.2, 1800, 0.25 * v, 600),
    chirp: (s, v) => { for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) s.tone('sine', 2400 + Math.random() * 900, 3300 + Math.random() * 500, 0.07, 0.05 * v, i * 0.12); },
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
        this.nextPluck = 0;
        this.chord = 0;
        this.track = 'drift';           // or 'shuffle'
        this.playing = 'drift';
        this.playingSince = 0;
        this.bus = null;                // everything the current track is connected to
        this.ear = null;                // where the player is, for distance
        this.onChange = () => {};
        try {
            const saved = JSON.parse(localStorage.getItem(STORE)) || {};
            if (saved.sound === false) this.sound = false;
            if (saved.music === false) this.music = false;
            if (saved.track === 'shuffle' || TRACKS[saved.track]) this.track = saved.track;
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

        this.startTrack(this.track === 'shuffle' ? TRACK_NAMES[Math.floor(Math.random() * TRACK_NAMES.length)] : this.track);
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
            sound: this.sound, music: this.music, track: this.track, soundVolume: this.soundVolume, musicVolume: this.musicVolume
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
    get trackLabel() { return this.track === 'shuffle' ? 'Shuffle' : TRACKS[this.track].label; }

    // Goes to the next track; Shuffle comes after the last one.
    nextTrack() {
        const all = [...TRACK_NAMES, 'shuffle'];
        this.track = all[(all.indexOf(this.track) + 1) % all.length];
        if (!this.music) this.toggleMusic(); else this.start();
        if (this.context && this.track !== 'shuffle') this.startTrack(this.track);
        this.store();
    }

    // The old track fades out while the new one comes in.
    startTrack(name) {
        const c = this.context, now = c.currentTime;
        const old = this.bus;
        if (old) {
            for (const g of old.gains) g.gain.setTargetAtTime(0, now, 0.8);
            setTimeout(() => {
                old.sources.forEach(s => s.stop());
                old.gains.forEach(g => g.disconnect());
            }, 5000);
        }
        const into = target => {
            const g = c.createGain();
            g.gain.setValueAtTime(0, now);
            g.gain.setTargetAtTime(1, now, 0.8);
            g.connect(target);
            return g;
        };
        const pad = into(this.warmth), bell = into(this.reverb), air = into(this.musicOut);
        this.bus = { pad, bell, air, gains: [pad, bell, air], sources: [] };
        this.playing = name;
        this.playingSince = now;
        this.nextChord = this.nextPluck = now;
        this.nextBell = now + 2;
        this.warmth.frequency.setTargetAtTime(this.brightness, now, 1);
        this.air(TRACKS[name].air);
        this.compose();
    }

    get brightness() { return TRACKS[this.playing].warmth * (1 - 0.65 * (this.depth || 0)); }

    compose() {
        const c = this.context;
        if (!this.music || c.state !== 'running') return;
        const now = c.currentTime;
        if (this.track === 'shuffle' && now - this.playingSince > SHUFFLE_SECONDS) {
            const others = TRACK_NAMES.filter(n => n !== this.playing);
            this.startTrack(others[Math.floor(Math.random() * others.length)]);
            return;
        }
        const track = TRACKS[this.playing];
        const between = ([from, to]) => from + Math.random() * (to - from);

        if (this.nextChord < now + 1.5) {
            const t = Math.max(now, this.nextChord);
            // Step to a different chord each time.
            const count = track.chords.length;
            this.chord = (this.chord + 1 + Math.floor(Math.random() * (count - 1))) % count;
            track.chords[this.chord].forEach((n, i) => {
                this.pad(NOTE(n), t + i * 0.7, i === 0 ? track.pad.bass : track.pad.volume, track);
            });
            this.nextChord = t + track.seconds;
        }
        if (track.bells && this.nextBell < now) {
            const { notes, wait, volume, ring } = track.bells;
            this.bell(NOTE(notes[Math.floor(Math.random() * notes.length)]), now + Math.random(), volume * (0.6 + Math.random() * 0.8), ring);
            this.nextBell = now + between(wait);
        }
        // compose() runs once a second, so plucked notes are planned a little ahead.
        while (track.pluck && this.nextPluck < now + 1.2) {
            const { every, volume, ring, up } = track.pluck;
            const notes = track.chords[this.chord % track.chords.length].slice(1);
            const note = notes[Math.floor(Math.random() * notes.length)] + up;
            this.bell(NOTE(note), Math.max(now, this.nextPluck), volume * (0.5 + Math.random() * 0.7), ring, 'triangle');
            this.nextPluck = Math.max(now, this.nextPluck) + between(every);
        }
    }

    pad(frequency, t, volume, { seconds, pad }) {
        const c = this.context;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + seconds * 0.4);
        gain.gain.setValueAtTime(volume, t + seconds * 0.73);
        gain.gain.linearRampToValueAtTime(0, t + seconds * 1.4);
        gain.connect(this.bus.pad);
        for (const detune of [-pad.spread, pad.spread]) {
            const osc = c.createOscillator();
            osc.type = pad.wave;
            osc.frequency.value = frequency;
            osc.detune.value = detune;
            osc.connect(gain);
            osc.start(t);
            osc.stop(t + seconds * 1.4 + 0.1);
        }
    }

    bell(frequency, t, volume, ring, wave = 'sine') {
        const c = this.context;
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + ring);
        gain.connect(this.bus.bell);
        const osc = c.createOscillator();
        osc.type = wave;
        osc.frequency.value = frequency;
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + ring + 0.1);
    }

    // Wind, rain or waves: noise that slowly rises and falls.
    air({ from, pitch, width, volume, swell, every }) {
        const c = this.context;
        const source = c.createBufferSource();
        source.buffer = this.airNoise ||= this.space(8, false);
        source.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = from;
        filter.frequency.value = pitch;
        filter.Q.value = width;
        const gain = c.createGain();
        gain.gain.value = volume;
        const wave = c.createOscillator();
        wave.frequency.value = 1 / every;
        const depth = c.createGain();
        depth.gain.value = swell;
        wave.connect(depth).connect(gain.gain);
        source.connect(filter).connect(gain).connect(this.bus.air);
        source.start();
        wave.start();
        this.bus.sources.push(source, wave);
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
        this.warmth.frequency.setTargetAtTime(this.brightness, this.context.currentTime, 1);
    }
}
