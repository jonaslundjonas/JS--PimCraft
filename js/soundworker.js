import { SOUNDS } from './sounds.js';

// Makes the sound effects on another thread, so the game never waits for them.
// First one version of everything, then the variations.
onmessage = ({ data: { rounds } }) => {
    for (let round = 0; round < rounds; round++) {
        for (const [name, { count, make }] of Object.entries(SOUNDS)) {
            if (round >= count) continue;
            const samples = make();
            postMessage({ name, samples }, [samples.buffer]);
        }
    }
    postMessage({ done: true });
    close();
};
