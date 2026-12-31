import { SOUNDS } from './sounds.js';
import { RATE, rnd } from './synth.js';
import { SHUFFLE_SECONDS, TRACKS, TRACK_NAMES } from './tracks.js';

// All sound is made in the browser: there are no audio files.
const STORE = 'pimcraft-audio';
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

const MAX_VOICES = 30;
const HEARING = 42;             // blocks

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
        this.yaw = 0;                   // which way the player looks, for left and right
        this.bank = {};                 // finished sounds: name -> list of buffers
        this.lastPlayed = {};
        this.voices = 0;
        this.nature = { bird: 4, night: 2, water: 1, deep: 5 };     // seconds until the next one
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

        // Effects go through a filter (dull under water) and partly into an echo (caves).
        this.effects = c.createGain();
        this.effects.gain.value = this.sound ? this.soundVolume : 0;
        this.effects.connect(limiter);
        this.muffle = c.createBiquadFilter();
        this.muffle.type = 'lowpass';
        this.muffle.frequency.value = 20000;
        this.muffle.connect(this.effects);
        this.echo = c.createConvolver();
        this.echo.buffer = this.space(1.9);
        this.echoLevel = c.createGain();
        this.echoLevel.gain.value = 0.05;
        this.muffle.connect(this.echoLevel).connect(this.echo).connect(this.effects);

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

        this.startTrack(this.track === 'shuffle' ? TRACK_NAMES[Math.floor(Math.random() * TRACK_NAMES.length)] : this.track);
        this.fadeMusic();
        this.compose();
        setInterval(() => this.compose(), 1000);
        this.prepare();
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
    // Makes all sounds in small steps, so the game never waits for it.
    prepare() {
        // First one version of everything, then the variations.
        const todo = [];
        for (let round = 0; round < 6; round++) {
            for (const [name, { count }] of Object.entries(SOUNDS)) if (round < count) todo.push([name, round]);
        }
        const work = () => {
            const until = performance.now() + 6;
            while (todo.length && performance.now() < until) {
                const [name, round] = todo.shift();
                if ((this.bank[name]?.length || 0) <= round) this.makeOne(name);
            }
            if (todo.length) setTimeout(work, 12);
        };
        work();
    }

    makeOne(name) {
        const made = this.bank[name] ||= [];
        if (made.length >= SOUNDS[name].count) return;
        const samples = SOUNDS[name].make();
        const buffer = this.context.createBuffer(1, samples.length, RATE);
        buffer.copyToChannel(samples, 0);
        made.push(buffer);
    }

    // at: where it happens. It gets quieter and duller with distance, and comes
    // from the left or right. material: 'wood', 'stone'... for steps and blocks.
    play(name, at = null, material = null, loudness = 1) {
        const c = this.context;
        if (!this.sound || !c || c.state !== 'running' || this.voices >= MAX_VOICES) return;
        const key = material ? `${name}-${material}` : name;
        const sound = SOUNDS[key];
        if (!sound) { console.warn('No sound', key); return; }
        const now = c.currentTime;
        if (now - (this.lastPlayed[key] || -1) < 0.03) return;       // the same thing twice at once
        this.lastPlayed[key] = now;

        let volume = sound.level * loudness, pan = 0, far = 0;
        if (at && this.ear) {
            const dx = at.x - this.ear.x, dy = at.y - this.ear.y, dz = at.z - this.ear.z;
            const distance = Math.hypot(dx, dy, dz);
            far = distance / HEARING;
            if (far >= 1) return;
            volume *= Math.pow(1 - far, 1.7);
            const side = (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / Math.max(1.5, distance);
            pan = Math.max(-0.85, Math.min(0.85, side));
        }
        if (!this.bank[key]?.length) this.makeOne(key);
        const made = this.bank[key];
        const source = c.createBufferSource();
        source.buffer = made[Math.floor(Math.random() * made.length)];
        source.playbackRate.value = 1 + rnd(0.055);
        const gain = c.createGain();
        gain.gain.value = volume * (1 + rnd(0.1));
        let last = source.connect(gain);
        if (far > 0.25) {
            const air = c.createBiquadFilter();
            air.type = 'lowpass';
            air.frequency.value = 14000 * Math.pow(1 - far, 1.6) + 500;
            last = last.connect(air);
        }
        if (c.createStereoPanner) {
            const side = c.createStereoPanner();
            side.pan.value = pan;
            last = last.connect(side);
        }
        last.connect(this.muffle);
        this.voices++;
        source.onended = () => { this.voices--; last.disconnect(); };
        source.start();
    }

    // The sounds of the land. where: { night, dark, swimming, birds, water, position }
    ambience(dt, where) {
        const n = this.nature, { ear } = this;
        if (!ear) return;
        const near = (r, up = 0) => ({ x: ear.x + rnd(r), y: ear.y + up, z: ear.z + rnd(r) });
        for (const k in n) n[k] -= dt;
        if (n.bird <= 0) {
            n.bird = rnd(2.5, 8);
            if (where.birds && where.night < 0.35 && where.dark < 0.25) this.play('chirp', near(22, 7));
        }
        if (n.night <= 0) {
            const dusk = where.night > 0.5 && where.dark < 0.3;
            n.night = rnd(0.7, 2.2);
            if (dusk) this.play(Math.random() < 0.05 ? 'owl' : 'cricket', near(16));
        }
        if (n.water <= 0) {
            n.water = rnd(1.2, 2.6);
            if (where.water) this.play('lap', where.water);
            if (where.lava) this.play('bubble', where.lava);
        }
        if (n.deep <= 0) {
            n.deep = rnd(2, 7);
            if (where.dark > 0.5) this.play(Math.random() < 0.2 ? 'rumble' : 'drip', near(12, 3));
        }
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

    // Called every frame: where the ears are, and what is around them.
    update(eye, yaw, darkness, swimming) {
        this.ear = eye;
        this.yaw = yaw;
        if (!this.context) return;
        const now = this.context.currentTime;
        if (swimming !== this.swimming) {
            this.swimming = swimming;
            this.muffle.frequency.setTargetAtTime(swimming ? 520 : 20000, now, 0.08);
        }
        if (Math.abs(darkness - (this.depth || 0)) < 0.05) return;
        this.depth = darkness;
        this.echoLevel.gain.setTargetAtTime(0.05 + 0.5 * darkness, now, 0.4);
        this.warmth.frequency.setTargetAtTime(this.brightness, now, 1);     // darker music deep down
    }
}
