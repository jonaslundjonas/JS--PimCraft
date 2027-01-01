const $ = id => document.getElementById(id);

const TIPS = [
    'HUNT BUNNIES, BUT BEWARE: THEIR KING KEEPS COUNT',
    'STRAWBERRIES AND HEARTS GIVE ENERGY BACK',
    'CATCH A HOT DOG FOR A HEALTHY SNACK',
    'SHADOW BUNNIES FEAR GLOWSTONE',
    'JELLY BLOCKS ARE VERY BOUNCY',
    'A ROCK WITH EYES IS NOT A ROCK',
    'JUMP WHEN THE KING LANDS',
    ['PRESS B FOR TOOLS, ANIMALS, FOOD AND BLOCKS', 'TAP THE GRID FOR TOOLS, ANIMALS, FOOD AND BLOCKS'],
    ['BUILD MODE HAS NO ENEMIES, AND U TAKES BACK MISTAKES', 'BUILD MODE HAS NO ENEMIES, AND UNDO TAKES BACK MISTAKES'],
    ['RIGHT CLICK TNT TO LIGHT IT, THEN RUN', 'TAP THE BLOCK BUTTON ON TNT TO LIGHT IT, THEN RUN'],
    'ONE TNT LIGHTS THE NEXT',
    'IN BUILD MODE YOU CAN START YOUR OWN FARM',
    'NO ANIMAL CAN JUMP OVER A FENCE',
    'PUT A STOP AT BOTH ENDS OF THE RAILS AND THE WAGON GOES TO AND FRO',
    ['PRESS H FOR THE GUIDE: EVERYTHING EXPLAINED', 'TAP HELP + GUIDE: EVERYTHING EXPLAINED'],
    'RAILS IN A CIRCLE NEED NO STOPS',
    'RAILS CLIMB CLIFFS UP TO 4 BLOCKS HIGH',
    'A WAGON CARRIES A PILE OF 4 BLOCKS',
    'AT A TRACK STOP EVERYTHING FALLS OFF THE WAGON',
    'AN ANIMAL ON THE RAILS GETS A FREE RIDE',
    'A SKY SPRING BOARD SHOOTS YOU 60 BLOCKS UP',
    'AN ELEVATOR CAN BE AS BIG AS 7 BY 7',
    'EVERYTHING YOU BUILD ON A TURNTABLE TURNS WITH IT',
    ['RIGHT CLICK A CHAIR TO SIT, AND A BED TO SLEEP', 'TAP THE BLOCK BUTTON ON A CHAIR TO SIT, AND ON A BED TO SLEEP'],
    'SOFAS SIDE BY SIDE BECOME ONE LONG SOFA',
    'A NIGHT IN BED GIVES ALL YOUR ENERGY BACK',
    'PUT FOOD ON THE GROUND AND HUNGRY ANIMALS COME TO IT',
    'BIRDS FLY DOWN FOR SEEDS AND WORMS',
    'EVERY ANIMAL LIKES A TREAT',
    'A SPRING NEVER RUNS DRY',
    'TWO WATER BLOCKS SIDE BY SIDE MAKE AN ENDLESS POOL',
    'PURPLE FROGS HAVE VERY LONG TONGUES',
    'A HUGE DRAGON LIVES SOMEWHERE IN THE WORLD',
    'ONLY THE ARROWS OF A CROSSBOW HURT THE DRAGON',
    'THE BUBBLE BLOWER CATCHES ENEMIES WITHOUT HURTING THEM',
    'A BUBBLE BURSTS WHEN IT TOUCHES SOMETHING',
    'EVEN THE BIRDS CAN BE CAUGHT IN A BUBBLE',
    'DRAGON FIRE CANNOT GO THROUGH WALLS',
    'DIVE UNDER WATER AND DRAGON FIRE CANNOT HURT YOU',
    'ARROWS HURT THE DRAGON MORE WHEN YOU ARE CLOSE',
    'YOUR DOG AND CAT WAIT WHEN YOU FLY, SWIM OR GO INTO A CAVE',
    'CELEBRATE WITH THE FIREWORKS FROM THE TOOLS',
    'POUR WATER IN A HOLE AND IT FILLS TO THE EDGE',
    'MONKEYS LIVE IN THE JUNGLE AND CLIMB THE TREES',
    'A PANDA NEVER SKIPS LUNCH',
    'TOO HARD? CHANGE THE DIFFICULTY ANY TIME',
    'WALK FAR: EVERY LAND LOOKS DIFFERENT',
    'WATER TURNS LAVA INTO STONE',
    'LAVA TAKES ALL YOUR ENERGY: GET OUT FAST',
    'KNOCK AN ENEMY INTO LAVA AND IT IS GONE',
    'DIAMONDS HIDE DEEP DOWN IN THE CAVES',
    'THE AXE FELLS A WHOLE TREE',
    'BOMBS DIG FAST, AND SOMETIMES YOUR OWN HOUSE'
];

export class Menu {
    constructor({ onPlay, onNew, onSave, onLoad, onMusic, onSound, onMusicVolume, onSoundVolume, onMode, onDifficulty, onSeason, onTrack, onGuide, onExit }) {
        const fileInput = $('file-input');
        $('playBtn').addEventListener('click', onPlay);
        $('modeBtn').addEventListener('click', onMode);
        $('difficultyBtn').addEventListener('click', onDifficulty);
        $('seasonBtn').addEventListener('click', onSeason);
        $('trackBtn').addEventListener('click', onTrack);
        $('newBtn').addEventListener('click', onNew);
        $('saveBtn').addEventListener('click', onSave);
        $('musicBtn').addEventListener('click', onMusic);
        $('soundBtn').addEventListener('click', onSound);
        $('musicVolume').addEventListener('input', e => onMusicVolume(e.target.value / 100));
        $('soundVolume').addEventListener('input', e => onSoundVolume(e.target.value / 100));
        $('helpBtn').addEventListener('click', () => this.help(true));
        $('guideBtn').addEventListener('click', onGuide);
        $('exitBtn').addEventListener('click', onExit);
        $('helpClose').addEventListener('click', () => this.help(false));
        $('loadBtn').addEventListener('click', () => {
            // Phones do not know .pimcraft files and would not let you choose one.
            if (document.body.classList.contains('touch')) fileInput.removeAttribute('accept');
            fileInput.click();
        });
        fileInput.addEventListener('change', async () => {
            const file = fileInput.files[0];
            fileInput.value = '';
            if (file) onLoad(await file.text());
        });

        // Mouse, keyboard and controller share one selection, so there is never
        // more than one highlighted button.
        this.items = [...document.querySelectorAll('#menu button, #menu input')];
        this.selected = this.items[0];
        for (const item of this.items) {
            item.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.select(item); });  // only when the mouse really moves
            item.addEventListener('focus', () => this.select(item));        // Tab
        }
        this.tip = Math.floor(Math.random() * TIPS.length);
        this.nextTip();
        setInterval(() => this.nextTip(), 6000);
        this.message();
        document.body.classList.remove('loading');      // the buttons work from here on
    }

    nextTip() {
        this.tip = (this.tip + 1) % TIPS.length;
        const tip = TIPS[this.tip];         // some have other words for a phone
        $('tip').innerText = Array.isArray(tip) ? tip[Number(document.body.classList.contains('touch'))] : tip;
    }

    // --- Choosing with the keyboard or a controller ---
    get isOpen() { return $('blocker').style.display !== 'none'; }
    get helpOpen() { return $('blocker').classList.contains('show-help'); }

    select(item) {
        if (this.selected === item && item.classList.contains('selected')) return;
        this.items.forEach(el => el.classList.toggle('selected', el === item));
        this.selected = item;
        if (document.activeElement !== item) item.focus({ preventScroll: true });
        item.scrollIntoView({ block: 'nearest' });
    }

    // Goes to the nearest button in that direction, as it looks on the screen.
    move(dx, dy) {
        if (this.helpOpen) return;
        const slider = this.selected.type === 'range';
        if (dx && slider) {
            this.selected.value = Number(this.selected.value) + dx * 10;
            this.selected.dispatchEvent(new Event('input'));
            return;
        }
        const middle = el => {
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2, half: r.width / 2 };
        };
        const from = middle(this.selected);
        let best = null, least = Infinity;
        for (const el of this.items) {
            if (el === this.selected) continue;
            const to = middle(el);
            const x = to.x - from.x, y = to.y - from.y;
            let cost;
            if (dx) {
                if (x * dx <= 0 || Math.abs(y) > 14) continue;      // stays in the row
                cost = Math.abs(x);
            } else {
                if (y * dy <= 14) continue;
                // The row next to this one, and there the button closest above or below.
                cost = Math.abs(y) * 20 + Math.max(0, Math.abs(x) - to.half) + Math.abs(x) * 0.01;
            }
            if (cost < least) { least = cost; best = el; }
        }
        if (best) this.select(best);
    }

    choose() {
        if (this.helpOpen) { this.help(false); return; }
        if (this.selected.type === 'range') return;
        // Browsers only open a file picker for a mouse or keyboard.
        if (this.selected.id === 'loadBtn' && navigator.userActivation && !navigator.userActivation.isActive) {
            this.message('USE MOUSE OR KEYBOARD TO LOAD A WORLD');
            return;
        }
        this.selected.click();
    }

    get playSelected() { return !this.helpOpen && this.selected.id === 'playBtn'; }

    // Returns true when the menu used the key.
    key(e) {
        if (!this.isOpen) return false;
        const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
        if (way) { this.move(...way); return true; }
        if (e.repeat) return e.code === 'Enter' || e.code === 'Space';
        if (e.code === 'Escape' && this.helpOpen) { this.help(false); return true; }
        if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { this.choose(); return true; }
        return false;
    }

    padConnected() {
        $('pad-help').classList.add('connected');
        document.body.classList.add('pad-connected');
    }

    // --- What it shows ---
    help(open) {
        $('blocker').classList.toggle('show-help', open);
        if (!open && this.isOpen) this.selected.focus({ preventScroll: true });
    }

    setAudio({ music, sound, musicVolume, soundVolume, trackLabel }) {
        $('trackBtn').innerText = `Track: ${trackLabel}`;
        $('musicVolume').value = music ? musicVolume * 100 : 0;
        $('soundVolume').value = sound ? soundVolume * 100 : 0;
        $('musicBtn').innerText = `Music: ${music ? 'ON' : 'OFF'}`;
        $('soundBtn').innerText = `Sound: ${sound ? 'ON' : 'OFF'}`;
    }

    setMode(build) { $('modeBtn').innerText = build ? 'Mode: Build' : 'Mode: Adventure'; }

    setDifficulty(name, label) {
        $('difficultyBtn').innerText = `Difficulty: ${label}`;
        $('difficultyBtn').className = `menu-btn ${name}${$('difficultyBtn').classList.contains('selected') ? ' selected' : ''}`;
    }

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

    show() {
        if (this.isOpen && $('blocker').style.display) return;
        $('blocker').style.display = 'flex';
        this.select(this.items[0]);
    }

    hide() {
        $('blocker').style.display = 'none';
        this.help(false);
        this.items.forEach(el => el.classList.remove('selected'));
        document.activeElement?.blur();
    }

    message(text = '', kind = '') {
        $('menu-message').innerText = text;
        $('menu-message').className = kind;
    }
}
