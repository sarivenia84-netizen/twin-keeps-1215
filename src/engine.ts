import {
  containsPoint,
  getLevelConfig,
  LEVELS,
  MAX_DT,
  type Difference,
  type Difficulty,
  type LevelConfig,
  type PanelSide,
} from './diffs.ts';

export type GameState = 'title' | 'tutorial' | 'ready' | 'playing' | 'paused' | 'clear' | 'intermission' | 'failed' | 'complete';
export type GameAction = 'start' | 'tutorial' | 'begin' | 'back' | 'hint' | 'pause' | 'resume' | 'next' | 'continue' | 'retry' | 'restart' | 'replay' | 'quit';

export type PointerResult =
  | { kind: 'hit'; side: PanelSide; x: number; y: number; difference: Difference }
  | { kind: 'miss'; side: PanelSide; x: number; y: number }
  | { kind: 'ignored'; side: PanelSide; x: number; y: number };

export class GameEngine {
  state: GameState = 'title';
  difficulty: Difficulty = 'normal';
  levelIndex = 0;
  level: LevelConfig = getLevelConfig(0);
  remaining = this.level.time;
  readyRemaining = 0;
  score = 0;
  roundScore = 0;
  levelScores = LEVELS.map(() => 0);
  scoreAtLevelStart = 0;
  misses = 0;
  found = new Set<string>();
  hitCounts = new Map<string, number>();
  hintsUsed = 0;
  hintCooldown = 0;
  hintTimer = 0;
  hintedId: string | null = null;

  get foundCount(): number {
    return this.found.size;
  }

  get hintsRemaining(): number {
    return Math.max(0, this.level.hints - this.hintsUsed);
  }

  setDifficulty(difficulty: Difficulty): boolean {
    if (this.state !== 'title' && this.state !== 'tutorial') return false;
    this.difficulty = difficulty;
    this.level = getLevelConfig(this.levelIndex, difficulty);
    this.remaining = this.level.time;
    return true;
  }

  dispatch(action: GameAction): boolean {
    switch (action) {
      case 'start':
      case 'tutorial':
        if (this.state !== 'title') return false;
        this.state = 'tutorial';
        return true;
      case 'begin':
        if (this.state !== 'tutorial') return false;
        this.startRun();
        return true;
      case 'back':
        if (this.state !== 'tutorial') return false;
        this.state = 'title';
        return true;
      case 'hint':
        return this.useHint();
      case 'pause':
        if (this.state !== 'playing') return false;
        this.state = 'paused';
        return true;
      case 'resume':
        if (this.state !== 'paused') return false;
        this.state = 'playing';
        return true;
      case 'next':
        if (this.state !== 'clear') return false;
        this.state = this.levelIndex === LEVELS.length - 1 ? 'complete' : 'intermission';
        return true;
      case 'continue':
        if (this.state !== 'intermission') return false;
        this.beginLevel(this.levelIndex + 1);
        return true;
      case 'retry':
        if (this.state !== 'failed') return false;
        this.beginLevel(this.levelIndex);
        return true;
      case 'restart':
        if (!['ready', 'playing', 'paused', 'failed'].includes(this.state)) return false;
        this.beginLevel(this.levelIndex);
        return true;
      case 'replay':
        if (this.state !== 'complete') return false;
        this.startRun();
        return true;
      case 'quit':
        if (this.state === 'title') return false;
        this.state = 'title';
        return true;
    }
  }

  startRun(): void {
    this.score = 0;
    this.roundScore = 0;
    this.scoreAtLevelStart = 0;
    this.levelScores = LEVELS.map(() => 0);
    this.beginLevel(0);
  }

  private beginLevel(index: number): void {
    if (index < 0 || index >= LEVELS.length) throw new RangeError(`Invalid level index ${index}`);
    this.score -= this.levelScores[index] ?? 0;
    this.levelScores[index] = 0;
    this.scoreAtLevelStart = this.score;
    this.levelIndex = index;
    this.level = getLevelConfig(index, this.difficulty);
    this.remaining = this.level.time;
    this.readyRemaining = 1.5;
    this.roundScore = 0;
    this.misses = 0;
    this.found = new Set<string>();
    this.hitCounts = new Map(this.level.differences.map((difference) => [difference.id, 0]));
    this.hintsUsed = 0;
    this.hintCooldown = 0;
    this.hintTimer = 0;
    this.hintedId = null;
    this.state = 'ready';
  }

  update(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const step = Math.min(dt, MAX_DT);
    if (this.state === 'ready') {
      this.readyRemaining = Math.max(0, this.readyRemaining - step);
      if (this.readyRemaining === 0) {
        this.remaining = this.level.time;
        this.state = 'playing';
      }
      return;
    }
    if (this.state !== 'playing') return;

    this.remaining = Math.max(0, this.remaining - step);
    this.hintCooldown = Math.max(0, this.hintCooldown - step);
    this.hintTimer = Math.max(0, this.hintTimer - step);
    if (this.hintTimer === 0) this.hintedId = null;
    if (this.remaining === 0) {
      this.state = 'failed';
      this.hintedId = null;
      this.hintTimer = 0;
    }
  }

  pointer(side: PanelSide, x: number, y: number): PointerResult {
    if (this.state !== 'playing' || !Number.isFinite(x) || !Number.isFinite(y)) return { kind: 'ignored', side, x, y };
    const containing = this.level.differences.filter((difference) => containsPoint(difference, x, y));
    const candidates = containing.filter((difference) => !this.found.has(difference.id)).sort((a, b) => a.w * a.h - b.w * b.h);
    const difference = candidates[0];
    if (!difference) {
      if (containing.some((item) => this.found.has(item.id))) return { kind: 'ignored', side, x, y };
      this.misses += 1;
      return { kind: 'miss', side, x, y };
    }

    this.found.add(difference.id);
    this.hitCounts.set(difference.id, 1);
    if (this.hintedId === difference.id) {
      this.hintedId = null;
      this.hintTimer = 0;
    }
    if (this.foundCount === this.level.differences.length) this.commitClear();
    return { kind: 'hit', side, x, y, difference };
  }

  private useHint(): boolean {
    if (this.state !== 'playing' || this.hintsRemaining <= 0 || this.hintCooldown > 0) return false;
    const unfound = this.level.differences.filter((difference) => !this.found.has(difference.id));
    const difference = unfound[this.hintsUsed % unfound.length];
    if (!difference) return false;
    this.hintsUsed += 1;
    this.hintedId = difference.id;
    this.hintTimer = 5;
    this.hintCooldown = 10;
    return true;
  }

  private commitClear(): void {
    if (this.state !== 'playing') return;
    this.roundScore = Math.max(0, Math.round(this.foundCount * 1000 + this.remaining * 20 - this.misses * 100));
    this.levelScores[this.levelIndex] = this.roundScore;
    this.score = this.scoreAtLevelStart + this.roundScore;
    this.state = 'clear';
    this.hintedId = null;
    this.hintTimer = 0;
  }
}
