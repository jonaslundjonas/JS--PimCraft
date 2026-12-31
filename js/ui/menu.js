const $ = id => document.getElementById(id);

const TIPS = [
    'HUNT BUNNIES, BUT BEWARE: THEIR KING KEEPS COUNT',
    'STRAWBERRIES AND HEARTS GIVE ENERGY BACK',
    'CATCH A HOT DOG FOR A HEALTHY SNACK',
    'SHADOW BUNNIES FEAR GLOWSTONE',
    'JELLY BLOCKS ARE VERY BOUNCY',
    'A ROCK WITH EYES IS NOT A ROCK',
    'JUMP WHEN THE KING LANDS',
    'PRESS B FOR TOOLS, ANIMALS AND BLOCKS',
    'BUILD MODE HAS NO ENEMIES, AND U TAKES BACK MISTAKES',
    'RIGHT CLICK TNT TO LIGHT IT, THEN RUN',
    'ONE TNT LIGHTS THE NEXT',
    'IN BUILD MODE YOU CAN START YOUR OWN FARM',
    'NO ANIMAL CAN JUMP OVER A FENCE',
    'A SPRING NEVER RUNS DRY',
    'WALK FAR: EVERY LAND LOOKS DIFFERENT',
    'WATER TURNS LAVA INTO STONE',
    'DIAMONDS HIDE DEEP DOWN IN THE CAVES',
    'THE AXE FELLS A WHOLE TREE',
    'BOMBS DIG FAST, AND SOMETIMES YOUR OWN HOUSE'
];

export class Menu {
    constructor({ onPlay, onNew, onSave, onLoad, onMusic, onSound, onMusicVolume, onSoundVolume, onMode, onSeason, onTrack }) {
        const fileInput = $('file-input');
        $('playBtn').addEventListener('click', onPlay);
        $('modeBtn').addEventListener('click', onMode);
        $('seasonBtn').addEventListener('click', onSeason);
        $('trackBtn').addEventListener('click', onTrack);
        $('newBtn').addEventListener('click', onNew);
        $('saveBtn').addEventListener('click', onSave);
        $('musicBtn').addEventListener('click', onMusic);
        $('soundBtn').addEventListener('click', onSound);
        $('musicVolume').addEventListener('input', e => onMusicVolume(e.target.value / 100));
        $('soundVolume').addEventListener('input', e => onSoundVolume(e.target.value / 100));
        $('helpBtn').addEventListener('click', () => this.help(true));
        $('helpClose').addEventListener('click', () => this.help(false));
        $('loadBtn').addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', async () => {
            const file = fileInput.files[0];
            fileInput.value = '';
            if (file) onLoad(await file.text());
        });

        // What a controller can choose. Loading is left out: browsers only
        // open a file picker for a mouse or keyboard.
        this.items = ['playBtn', 'modeBtn', 'seasonBtn', 'newBtn', 'saveBtn', 'musicBtn', 'musicVolume', 'soundBtn', 'soundVolume', 'trackBtn', 'helpBtn'].map($);
        this.selected = 0;
        this.tip = Math.floor(Math.random() * TIPS.length);
        this.nextTip();
        setInterval(() => this.nextTip(), 6000);
        this.message();
    }

    nextTip() {
        this.tip = (this.tip + 1) % TIPS.length;
        $('tip').innerText = TIPS[this.tip];
    }

    // --- Controller ---
    get helpOpen() { return $('blocker').classList.contains('show-help'); }

    moveSelection(step) {
        if (this.helpOpen) return;
        this.selected = (this.selected + step + this.items.length) % this.items.length;
        this.items.forEach((el, i) => el.classList.toggle('pad-selected', i === this.selected));
    }

    // Left and right change a slider when one is selected.
    sideways(step) {
        const item = this.items[this.selected];
        if (this.helpOpen || item.type !== 'range') { this.moveSelection(step); return; }
        item.value = Number(item.value) + step * 10;
        item.dispatchEvent(new Event('input'));
    }

    chooseSelection(play) {
        if (this.helpOpen) this.help(false);
        else if (this.selected === 0) play();
        else this.items[this.selected].click();
    }

    padConnected() {
        $('pad-help').classList.add('connected');
        document.body.classList.add('pad-connected');
    }

    // --- What it shows ---
    help(open) { $('blocker').classList.toggle('show-help', open); }

    setAudio({ music, sound, musicVolume, soundVolume, trackLabel }) {
        $('trackBtn').innerText = `Track: ${trackLabel}`;
        $('musicVolume').value = music ? musicVolume * 100 : 0;
        $('soundVolume').value = sound ? soundVolume * 100 : 0;
        $('musicBtn').innerText = `Music: ${music ? 'ON' : 'OFF'}`;
        $('soundBtn').innerText = `Sound: ${sound ? 'ON' : 'OFF'}`;
    }

    setMode(build) { $('modeBtn').innerText = build ? 'Mode: Build, no enemies' : 'Mode: Adventure'; }

    setSeason(name, label) {
        $('seasonBtn').innerText = `Season: ${label}`;
        document.body.classList.remove('spring', 'summer', 'autumn', 'winter');
        document.body.classList.add(name);
    }

    // The title view is used until the first game starts.
    setTitle(title) {
        document.body.classList.toggle('title', title);
        $('playBtn').innerText = title ? 'PLAY' : 'CONTINUE';
    }

    show() { $('blocker').style.display = 'flex'; }
    hide() {
        $('blocker').style.display = 'none';
        this.help(false);
        this.selected = 0;
        this.items.forEach(el => el.classList.remove('pad-selected'));
        document.activeElement?.blur();
    }

    message(text = '', kind = '') {
        $('menu-message').innerText = text;
        $('menu-message').className = kind;
    }
}
