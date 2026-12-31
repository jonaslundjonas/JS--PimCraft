// Seasons only change how the world looks, never which blocks are there.
// tiles: which picture replaces which. weather: what falls from the sky.
export const SEASONS = {
    spring: {
        label: 'Spring', flowers: 2.4, tiles: { leaves: 'leaves_blossom', leaves_birch: 'leaves_blossom' }, share: 0.45,
        weather: { color: 0xFFB7D5, count: 110, fall: 0.9, sway: 1.1, size: 0.09 }, warmth: [1, 1, 1]
    },
    summer: { label: 'Summer', flowers: 1, tiles: {}, share: 1, weather: null, warmth: [1.03, 1.01, 0.95] },
    autumn: {
        label: 'Autumn', flowers: 0.15, share: 1, warmth: [1.05, 0.98, 0.9],
        tiles: { leaves: 'leaves_autumn', leaves_birch: 'leaves_gold', grass_top: 'grass_autumn', grass_side: 'grass_side_autumn' },
        weather: { color: 0xE07A1F, count: 130, fall: 1.2, sway: 1.8, size: 0.13 }
    },
    winter: {
        label: 'Winter', flowers: 0, share: 1, warmth: [0.94, 0.98, 1.08], snow: true,
        tiles: { leaves: 'leaves_snow', leaves_birch: 'leaves_snow', leaves_spruce: 'leaves_snow', grass_top: 'snow', grass_side: 'snow_side' },
        weather: { color: 0xFFFFFF, count: 420, fall: 2.6, sway: 0.7, size: 0.1 }
    }
};
export const SEASON_NAMES = Object.keys(SEASONS);
