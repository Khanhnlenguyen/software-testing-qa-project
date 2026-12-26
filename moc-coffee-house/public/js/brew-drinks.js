/** Tính chất quang học của từng thức uống: màu tán xạ, hệ số hấp thụ mỗi xentimét và phông nền. */
const rgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);

const layer = (scatter, density, absorb) => ({ scatter: rgb(scatter), density, absorb });

const ORANGE = rgb('#f59a26');
const LEMON = rgb('#e8d24a');

export const DRINKS = {
  coffee: {
    word: 'Sữa Đá',
    wall: '#f3e4d4',
    words: '#d9b892',
    ink: '#1a1a1a',
    tint: rgb('#e07a2a'),
    top: layer('#4a2210', 0.42, [0.1, 0.32, 0.62]),
    low: layer('#e9c79c', 0.95, [0.01, 0.05, 0.1]),
    split: [0.12, 0.3, 0.46],
  },
  coldbrew: {
    word: 'Cold Brew',
    wall: '#f8cecc',
    words: '#e6a19b',
    ink: '#1a1a1a',
    tint: rgb('#ff7a1c'),
    top: layer('#3a1208', 0.1, [0.16, 0.52, 1.05]),
    low: layer('#7a2a0c', 0.08, [0.07, 0.3, 0.8]),
    split: [0.1, 0.24, 0.4],
    slice: ORANGE,
  },
  espresso: {
    word: 'Espresso',
    wall: '#e8e2dc',
    words: '#c0b0a3',
    ink: '#1a1a1a',
    tint: rgb('#c4601f'),
    top: layer('#2b1008', 0.9, [0.4, 0.9, 1.5]),
    low: layer('#3a170a', 0.7, [0.3, 0.8, 1.4]),
    split: [0.2, 0.3, 0.4],
    froth: [...rgb('#c98a4b'), 0.93],
  },
  matcha: {
    word: 'Matcha',
    wall: '#bfdcb5',
    words: '#8fbf7b',
    ink: '#1a1a1a',
    tint: rgb('#8fbf2a'),
    top: layer('#6f9a2c', 1.1, [0.08, 0.02, 0.2]),
    low: layer('#f4f1e2', 1.15, [0.01, 0.01, 0.03]),
    split: [0.42, 0.5, 0.58],
    froth: [...rgb('#a9c65c'), 0.7],
  },
  peach: {
    word: 'Đào Cam',
    wall: '#ffe6cc',
    words: '#f5bf82',
    ink: '#1a1a1a',
    tint: rgb('#ff8a2a'),
    top: layer('#f2ad55', 0.05, [0.01, 0.07, 0.24]),
    low: layer('#f2a04a', 0.1, [0.015, 0.12, 0.42]),
    split: [0.1, 0.28, 0.44],
    slice: ORANGE,
  },
  tea: {
    word: 'Chanh',
    wall: '#fff2cc',
    words: '#e2cb7c',
    ink: '#1a1a1a',
    tint: rgb('#f2b51c'),
    top: layer('#f1e08c', 0.06, [0.02, 0.03, 0.2]),
    low: layer('#ecd05a', 0.1, [0.02, 0.06, 0.34]),
    split: [0.08, 0.24, 0.4],
    slice: LEMON,
  },
};
export const toRgb = rgb;
