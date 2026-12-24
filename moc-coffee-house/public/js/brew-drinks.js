/** Tính chất quang học của từng thức uống: màu tán xạ, hệ số hấp thụ mỗi xentimét và phông nền. */
const rgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);

const layer = (scatter, density, absorb) => ({ scatter: rgb(scatter), density, absorb });

const ORANGE = rgb('#f59a26');
const LEMON = rgb('#e8d24a');

export const DRINKS = {
  coffee: {
    word: 'Sữa Đá',
    wall: '#d99a5b',
    words: '#fff1dc',
    ink: '#2a170b',
    tint: rgb('#e07a2a'),
    top: layer('#4a2210', 0.42, [0.1, 0.32, 0.62]),
    low: layer('#e9c79c', 0.95, [0.01, 0.05, 0.1]),
    split: [0.12, 0.3, 0.46],
  },
  coldbrew: {
    word: 'Cold Brew',
    wall: '#e56f35',
    words: '#ffe6d1',
    ink: '#2a0f05',
    tint: rgb('#ff7a1c'),
    top: layer('#3a1208', 0.1, [0.16, 0.52, 1.05]),
    low: layer('#7a2a0c', 0.08, [0.07, 0.3, 0.8]),
    split: [0.1, 0.24, 0.4],
    slice: ORANGE,
  },
  espresso: {
    word: 'Espresso',
    wall: '#5a3524',
    words: '#e8c199',
    ink: '#fbeedd',
    night: true,
    tint: rgb('#c4601f'),
    top: layer('#2b1008', 0.9, [0.4, 0.9, 1.5]),
    low: layer('#3a170a', 0.7, [0.3, 0.8, 1.4]),
    split: [0.2, 0.3, 0.4],
    froth: [...rgb('#c98a4b'), 0.93],
  },
  matcha: {
    word: 'Matcha',
    wall: '#93b45a',
    words: '#f6fae0',
    ink: '#17230a',
    tint: rgb('#8fbf2a'),
    top: layer('#6f9a2c', 1.1, [0.08, 0.02, 0.2]),
    low: layer('#f4f1e2', 1.15, [0.01, 0.01, 0.03]),
    split: [0.42, 0.5, 0.58],
    froth: [...rgb('#a9c65c'), 0.7],
  },
  peach: {
    word: 'Đào Cam',
    wall: '#f3a06c',
    words: '#fff0df',
    ink: '#33150a',
    tint: rgb('#ff8a2a'),
    top: layer('#f2ad55', 0.05, [0.01, 0.07, 0.24]),
    low: layer('#f2a04a', 0.1, [0.015, 0.12, 0.42]),
    split: [0.1, 0.28, 0.44],
    slice: ORANGE,
  },
  tea: {
    word: 'Chanh',
    wall: '#e6c84a',
    words: '#fffbe2',
    ink: '#2a2206',
    tint: rgb('#f2b51c'),
    top: layer('#f1e08c', 0.06, [0.02, 0.03, 0.2]),
    low: layer('#ecd05a', 0.1, [0.02, 0.06, 0.34]),
    split: [0.08, 0.24, 0.4],
    slice: LEMON,
  },
};
export const toRgb = rgb;
