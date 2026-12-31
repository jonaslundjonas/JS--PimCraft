// Ambient tracks. Nothing is recorded: each one is a set of rules, so it never
// repeats. Notes are MIDI numbers; the first note of a chord is the bass.
// pad: the slow chords. bells: single notes with a long echo. pluck: a slow
// stream of soft notes from the chord. air: wind, rain or waves.
export const TRACKS = {
    drift: {
        label: 'Drift', seconds: 15, warmth: 900,
        chords: [[41, 57, 60, 64, 67], [45, 55, 60, 64, 71], [36, 55, 59, 62, 64], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [43, 57, 59, 62, 64]],
        pad: { wave: 'triangle', volume: 0.05, bass: 0.11, spread: 5 },
        bells: { notes: [72, 74, 76, 79, 81, 84, 86, 88], wait: [3, 11], volume: 0.035, ring: 4 },
        air: { from: 'bandpass', pitch: 380, width: 0.8, volume: 0.018, swell: 0.012, every: 16 }
    },
    space: {
        label: 'Deep Space', seconds: 24, warmth: 480,
        chords: [[29, 41, 48, 56, 63], [32, 44, 51, 58, 63], [27, 39, 46, 53, 58], [34, 46, 53, 60, 61]],
        pad: { wave: 'sawtooth', volume: 0.032, bass: 0.12, spread: 11 },
        bells: { notes: [84, 87, 91, 94, 96, 99], wait: [8, 20], volume: 0.016, ring: 7 },
        air: { from: 'lowpass', pitch: 140, width: 0.5, volume: 0.09, swell: 0.05, every: 28 }
    },
    rain: {
        label: 'Rain Garden', seconds: 14, warmth: 1100,
        chords: [[38, 57, 62, 64, 69], [43, 59, 62, 67, 69], [35, 57, 62, 66, 69], [40, 59, 64, 66, 71]],
        pad: { wave: 'sine', volume: 0.05, bass: 0.1, spread: 4 },
        pluck: { every: [0.9, 2.6], volume: 0.05, ring: 1.8, up: 12 },
        air: { from: 'highpass', pitch: 3200, width: 0.4, volume: 0.011, swell: 0.004, every: 22 }
    },
    ice: {
        label: 'Frozen Lake', seconds: 18, warmth: 2200,
        chords: [[48, 67, 72, 74, 79], [45, 67, 72, 76, 83], [52, 67, 71, 78, 79], [50, 69, 74, 76, 81]],
        pad: { wave: 'sine', volume: 0.032, bass: 0.05, spread: 7 },
        bells: { notes: [79, 83, 86, 88, 91, 95, 98], wait: [1.6, 6], volume: 0.03, ring: 5.5 },
        air: { from: 'bandpass', pitch: 900, width: 2.5, volume: 0.012, swell: 0.01, every: 12 }
    },
    evening: {
        label: 'Warm Evening', seconds: 13, warmth: 760,
        chords: [[41, 60, 64, 67, 69], [46, 60, 62, 65, 69], [43, 58, 62, 65, 69], [36, 58, 62, 64, 67], [38, 57, 60, 65, 69]],
        pad: { wave: 'triangle', volume: 0.05, bass: 0.12, spread: 6 },
        pluck: { every: [1.6, 3.4], volume: 0.042, ring: 2.8, up: 0 },
        air: { from: 'bandpass', pitch: 5200, width: 9, volume: 0.007, swell: 0.006, every: 1.7 }
    },
    ocean: {
        label: 'Ocean', seconds: 20, warmth: 700,
        chords: [[40, 59, 64, 66, 71], [45, 59, 61, 64, 69], [47, 59, 63, 66, 71], [42, 57, 61, 64, 69]],
        pad: { wave: 'triangle', volume: 0.042, bass: 0.1, spread: 5 },
        bells: { notes: [71, 76, 78, 83, 88], wait: [7, 16], volume: 0.024, ring: 5 },
        air: { from: 'lowpass', pitch: 620, width: 0.4, volume: 0.06, swell: 0.052, every: 9 }
    }
};
export const TRACK_NAMES = Object.keys(TRACKS);
export const SHUFFLE_SECONDS = 240;         // how long each one plays in Shuffle
