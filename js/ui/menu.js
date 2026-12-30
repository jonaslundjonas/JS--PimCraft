const $ = id => document.getElementById(id);

export class Menu {
    constructor({ onPlay, onNew, onSave, onLoad }) {
        const fileInput = $('file-input');
        $('instructions').addEventListener('click', e => {
            if (e.target.tagName !== 'BUTTON') onPlay();
        });
        $('newBtn').addEventListener('click', onNew);
        $('saveBtn').addEventListener('click', onSave);
        $('loadBtn').addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', async () => {
            const file = fileInput.files[0];
            fileInput.value = '';
            if (file) onLoad(await file.text());
        });
        this.message();
    }

    show() { $('blocker').style.display = 'flex'; }
    hide() { $('blocker').style.display = 'none'; }

    message(text = 'CLICK TO PLAY', kind = '') {
        $('menu-message').innerText = text;
        $('menu-message').className = kind;
    }
}
