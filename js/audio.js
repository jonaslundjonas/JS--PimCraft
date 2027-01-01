import { PHONE } from './config.js';
import { SOUNDS } from './sounds.js';
import { RATE, rnd } from './synth.js';
import { SHUFFLE_SECONDS, TRACKS, TRACK_NAMES } from './tracks.js';

// All sound is made in the browser: there are no audio files.
const STORE = 'pimcraft-audio';
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

const MAX_VOICES = PHONE ? 14 : 30;
const ROUNDS = PHONE ? 2 : 6;     // versions of each effect; fewer on a phone, to save memory
const HEARING = 42;             // blocks
const OPEN = 18000;             // a filter that lets everything through
const MUSIC_RATE = 24000;       // plenty for soft music, and half the work

export class Audio {
    constructor() {
        this.sound = true;
        this.music = true;
        this.musicVolume = 0.5;         // 0..1
        this.soundVolume = 0.6;
        this.context = null;
        this.nextChord = 0;
        this.untilBell = 2;             // seconds into the next piece of music
        this.untilPluck = 0;
        this.piece = null;              // music that is ready to play
        this.baking = false;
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

        this.prepare();

        // Browsers only allow sound after a click or a key press.
        for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, () => this.start());
        document.addEventListener('visibilitychange', () => {
            if (!this.context) return;
            if (document.hidden) this.context.suspend(); else this.context.resume();
        });
    }

    start() {
        if (!this.context) this.build();
        if (this.context && this.context.state !== 'running' && !document.hidden) this.context.resume().catch(() => {});
    }

    build() {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        // A little more delay gives the sound a safety margin when the phone is busy.
        const c = this.context = new Context({ latencyHint: PHONE ? 0.06 : 'balanced' });
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 10;
        limiter.ratio.value = 12;
        limiter.connect(c.destination);

        // Effects go through a filter (dull under water), and in caves also into an echo.
        this.effects = c.createGain();
        this.effects.gain.value = this.sound ? this.soundVolume : 0;
        this.effects.connect(limiter);
        this.muffle = c.createBiquadFilter();
        this.muffle.type = 'lowpass';
        this.muffle.frequency.value = 20000;
        this.muffle.connect(this.effects);
        this.echoLevel = c.createGain();
        this.echoLevel.gain.value = 0;
        this.echoing = false;

        this.musicOut = c.createGain();
        this.musicOut.gain.value = 0;
        this.musicOut.connect(limiter);
        this.warmth = c.createBiquadFilter();       // darker music deep down
        this.warmth.type = 'lowpass';
        this.warmth.frequency.value = OPEN;
        this.warmth.connect(this.musicOut);

        this.startTrack(this.track === 'shuffle' ? TRACK_NAMES[Math.floor(Math.random() * TRACK_NAMES.length)] : this.track);
        this.fadeMusic();
        this.compose();
        setInterval(() => this.compose(), 500);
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
    // All effects are made once, on another thread. Old browsers do it here, in small steps.
    prepare() {
        try {
            this.maker = new Worker(new URL('./soundworker.js', import.meta.url), { type: 'module' });
            this.maker.onmessage = ({ data }) => {
                if (data.done) { this.maker = null; return; }
                (this.bank[data.name] ||= []).push(data.samples);
            };
            this.maker.onerror = () => { this.maker = null; this.prepareHere(); };
            this.maker.postMessage({ rounds: ROUNDS });
        } catch { this.maker = null; this.prepareHere(); }
    }

    prepareHere() {
        const todo = Object.keys(SOUNDS);
        const work = () => {
            const name = todo.shift();
            if (!this.bank[name]) this.makeOne(name);
            if (todo.length) setTimeout(work, 30);
        };
        work();
    }

    makeOne(name) { (this.bank[name] ||= []).push(SOUNDS[name].make()); }

    // Samples become a buffer the first time they are played.
    bufferOf(name) {
        const made = this.bank[name], i = Math.floor(Math.random() * made.length);
        if (made[i] instanceof Float32Array) {
            const buffer = this.context.createBuffer(1, made[i].length, RATE);
            buffer.copyToChannel(made[i], 0);
            made[i] = buffer;
        }
        return made[i];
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
        if (!this.bank[key]) {
            if (this.maker) return;                 // still being made; no reason to stop the game
            this.makeOne(key);
        }
        const source = c.createBufferSource();
        source.buffer = this.bufferOf(key);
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
            n.bird = rnd(4, 11);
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
            old.gain.gain.cancelScheduledValues(now);
            old.gain.gain.setTargetAtTime(0, now, 0.8);
            setTimeout(() => {
                old.sources.forEach(s => s.stop());
                old.gain.disconnect();
            }, 6000);
        }
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.setTargetAtTime(1, now, 0.8);
        gain.connect(this.warmth);
        this.bus = { gain, sources: [] };
        this.playing = name;
        this.playingSince = now;
        this.nextChord = now;
        this.untilBell = 2;
        this.untilPluck = 0;
        this.piece = null;
        this.setWarmth();
        this.air(TRACKS[name].air);
        this.compose();
    }

    setWarmth() {
        const { warmth } = TRACKS[this.playing];
        this.warmth.frequency.setTargetAtTime(OPEN * Math.pow(warmth * 0.5 / OPEN, this.depth || 0), this.context.currentTime, 1);
    }

    // Twice a second: plays the piece that is ready, and has the next one made.
    // All the hard work, like the echo of a huge hall, is done in advance. So a
    // busy phone cannot make the music crackle.
    compose() {
        const c = this.context;
        if (!this.music || c.state !== 'running') return;
        const now = c.currentTime;
        if (this.track === 'shuffle' && now - this.playingSince > SHUFFLE_SECONDS) {
            const others = TRACK_NAMES.filter(n => n !== this.playing);
            this.startTrack(others[Math.floor(Math.random() * others.length)]);
            return;
        }
        if (this.piece && this.nextChord < now + 1.5) {
            const source = c.createBufferSource(), { bus } = this;
            source.buffer = this.piece;
            source.connect(bus.gain);
            const t = Math.max(now + 0.05, this.nextChord);
            source.start(t);
            bus.sources.push(source);
            source.onended = () => { source.disconnect(); bus.sources = bus.sources.filter(s => s !== source); };
            this.nextChord = t + TRACKS[this.playing].seconds;
            this.piece = null;
        }
        if (!this.piece && !this.baking) this.bake();
    }

    async bake() {
        const { bus } = this;
        this.baking = true;
        try {
            const piece = await this.makePiece(TRACKS[this.playing]);
            if (bus === this.bus) this.piece = piece;       // unless the track changed meanwhile
        } catch (err) { console.warn('No music', err); }
        this.baking = false;
        if (bus !== this.bus || this.nextChord < this.context.currentTime) this.compose();
    }

    // One chord, with the bells and plucked notes that go with it, and its echo.
    makePiece(track) {
        // Step to a different chord each time.
        const count = track.chords.length;
        this.chord = (this.chord + 1 + Math.floor(Math.random() * (count - 1))) % count;
        const chord = track.chords[this.chord];
        const length = track.seconds * 1.4 + chord.length * 0.7 + 4;
        let c;
        try { c = new OfflineAudioContext(2, Math.ceil(length * MUSIC_RATE), MUSIC_RATE); }
        catch { c = new OfflineAudioContext(2, Math.ceil(length * 44100), 44100); }

        const warm = c.createBiquadFilter();
        warm.type = 'lowpass';
        warm.frequency.value = track.warmth;
        const hall = c.createConvolver();
        hall.buffer = this.hall?.sampleRate === c.sampleRate ? this.hall : this.hall = this.space(5, true, c);
        const wet = c.createGain();
        wet.gain.value = 0.9;
        warm.connect(c.destination);
        warm.connect(hall);
        hall.connect(wet).connect(c.destination);

        const between = ([from, to]) => from + Math.random() * (to - from);
        const any = list => list[Math.floor(Math.random() * list.length)];
        chord.forEach((n, i) => this.pad(c, warm, NOTE(n), i * 0.7, i === 0 ? track.pad.bass : track.pad.volume, track));
        if (track.bells) {
            const { notes, wait, volume, ring } = track.bells;
            for (; this.untilBell < track.seconds; this.untilBell += between(wait)) {
                this.bell(c, hall, NOTE(any(notes)), this.untilBell, volume * (0.6 + Math.random() * 0.8), ring);
            }
            this.untilBell -= track.seconds;
        }
        if (track.pluck) {
            const { every, volume, ring, up } = track.pluck;
            for (; this.untilPluck < track.seconds; this.untilPluck += between(every)) {
                this.bell(c, hall, NOTE(any(chord.slice(1)) + up), this.untilPluck, volume * (0.5 + Math.random() * 0.7), ring, 'triangle');
            }
            this.untilPluck -= track.seconds;
        }
        return c.startRendering();
    }

    pad(c, out, frequency, t, volume, { seconds, pad }) {
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + seconds * 0.4);
        gain.gain.setValueAtTime(volume, t + seconds * 0.73);
        gain.gain.linearRampToValueAtTime(0, t + seconds * 1.4);
        gain.connect(out);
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

    bell(c, out, frequency, t, volume, ring, wave = 'sine') {
        const gain = c.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + ring);
        gain.connect(out);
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
        source.connect(filter).connect(gain).connect(this.bus.gain);
        source.start();
        wave.start();
        this.bus.sources.push(source, wave);
    }

    // Stereo noise; fading makes it the echo of a very large room.
    space(seconds, fading = true, c = this.context) {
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
        this.setWarmth();
        this.setEcho(darkness);
    }

    // The echo costs a lot, so it is only connected when you are in a cave.
    setEcho(darkness) {
        const c = this.context, wanted = darkness > 0.15;
        if (wanted && !this.echoing) {
            if (!this.echo) {
                this.echo = c.createConvolver();
                this.echo.buffer = this.space(PHONE ? 1.1 : 1.9);
                this.echoLevel.connect(this.echo).connect(this.effects);
            }
            this.muffle.connect(this.echoLevel);
        }
        // In and out of a cave quickly: only the last time counts.
        if (!wanted && this.echoing) {
            clearTimeout(this.echoTimer);
            this.echoTimer = setTimeout(() => { if (!this.echoing) this.muffle.disconnect(this.echoLevel); }, 3000);
        }
        this.echoing = wanted;
        this.echoLevel.gain.setTargetAtTime(wanted ? 0.55 * darkness : 0, c.currentTime, 0.4);
    }
}
