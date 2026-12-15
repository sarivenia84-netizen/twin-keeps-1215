export type PanelSide = 'left' | 'right';
export type Difficulty = 'easy' | 'normal' | 'hard';

export interface Difference {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  focus?: boolean;
}

export interface LevelDefinition {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  time: number;
  hints: number;
  scene: string;
  differences: Difference[];
}

export interface LevelConfig extends Omit<LevelDefinition, 'time' | 'hints'> {
  time: number;
  hints: number;
  difficulty: Difficulty;
}

export const LOGICAL_SIZE = 720;
export const MAX_DT = 0.05;

export const LEVELS: LevelDefinition[] = [
  {
    id: 'snowbound-cabin',
    title: 'Snowbound Cabin',
    subtitle: 'A quiet morning has left a few things out of place.',
    location: 'Pinewhite Pass · Field 01',
    time: 75,
    hints: 3,
    scene: new URL('./levels/level1.svg', import.meta.url).href,
    differences: [
      { id: 'chimney-smoke', label: 'The chimney smoke has changed', x: 420, y: 40, w: 130, h: 140 },
      { id: 'attic-window', label: 'The attic window is different', x: 318, y: 208, w: 84, h: 84 },
      { id: 'door-wreath', label: 'The decoration on the door has changed', x: 320, y: 400, w: 80, h: 80 },
      { id: 'pine-star', label: 'Something atop the pine is missing', x: 570, y: 235, w: 80, h: 80 },
      { id: 'snowman-scarf', label: 'The snowman has a different scarf', x: 58, y: 510, w: 56, h: 34, focus: true },
    ],
  },
  {
    id: 'ballooning-valley',
    title: 'Ballooning Valley',
    subtitle: 'Up here, even the smallest detail can drift away.',
    location: 'Cirrus Valley · Field 02',
    time: 75,
    hints: 3,
    scene: new URL('./levels/level2.svg', import.meta.url).href,
    differences: [
      { id: 'sun-rays', label: 'The sun is missing some rays', x: 60, y: 35, w: 70, h: 70, focus: true },
      { id: 'cloud-birds', label: 'The flock of birds has changed', x: 45, y: 90, w: 150, h: 90 },
      { id: 'distant-balloon', label: 'The distant balloon has changed', x: 525, y: 85, w: 110, h: 140 },
      { id: 'balloon-stripe', label: 'The large balloon has a different stripe', x: 300, y: 90, w: 120, h: 280 },
      { id: 'river-boat', label: 'The boat on the river has a different flag', x: 230, y: 500, w: 120, h: 100 },
    ],
  },
  {
    id: 'frozen-observatory',
    title: 'Frozen Observatory',
    subtitle: 'One last look between the stars and the snow.',
    location: 'Borealis Summit · Field 03',
    time: 75,
    hints: 3,
    scene: new URL('./levels/level3.svg', import.meta.url).href,
    differences: [
      { id: 'moon-craters', label: 'The moon has different craters', x: 570, y: 60, w: 60, h: 60, focus: true },
      { id: 'constellation', label: 'A constellation has rearranged itself', x: 40, y: 60, w: 170, h: 130 },
      { id: 'dome-shutter', label: 'The observatory shutter has changed', x: 310, y: 180, w: 100, h: 160 },
      { id: 'door-light', label: 'The observatory doorway glows differently', x: 320, y: 410, w: 80, h: 110 },
      { id: 'satellite-dish', label: 'The satellite dish points another way', x: 520, y: 340, w: 130, h: 150 },
    ],
  },
];

export function getLevelConfig(index: number, difficulty: Difficulty = 'normal'): LevelConfig {
  const definition = LEVELS[index];
  if (!definition) throw new RangeError(`Unknown level index: ${index}`);
  const timeScale = difficulty === 'easy' ? 1.35 : difficulty === 'hard' ? 0.75 : 1;
  const hintAdjustment = difficulty === 'easy' ? 1 : difficulty === 'hard' ? -1 : 0;
  return {
    ...definition,
    time: Math.round(definition.time * timeScale),
    hints: Math.max(1, definition.hints + hintAdjustment),
    difficulty,
    differences: definition.differences.map((difference) => ({ ...difference })),
  };
}

export function containsPoint(difference: Difference, x: number, y: number): boolean {
  return x >= difference.x && x <= difference.x + difference.w && y >= difference.y && y <= difference.y + difference.h;
}

export function validateLevelDefinition(level: LevelDefinition): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  if (level.differences.length < 5) errors.push(`${level.id}: at least five differences are required`);
  if (!level.differences.some((difference) => difference.focus)) errors.push(`${level.id}: a small focus hit box is required`);

  for (const difference of level.differences) {
    if (ids.has(difference.id)) errors.push(`${level.id}: duplicate difference id ${difference.id}`);
    ids.add(difference.id);
    if (!difference.label.trim()) errors.push(`${level.id}/${difference.id}: label is required`);
    const values = [difference.x, difference.y, difference.w, difference.h];
    if (values.some((value) => !Number.isFinite(value))) errors.push(`${level.id}/${difference.id}: hit box must be finite`);
    if (difference.w < 30 || difference.h < 30) errors.push(`${level.id}/${difference.id}: hit box must be at least 30 × 30`);
    if (difference.x < 0 || difference.y < 0 || difference.x + difference.w > LOGICAL_SIZE || difference.y + difference.h > LOGICAL_SIZE) {
      errors.push(`${level.id}/${difference.id}: hit box lies outside the ${LOGICAL_SIZE} × ${LOGICAL_SIZE} scene`);
    }
  }
  return errors;
}
