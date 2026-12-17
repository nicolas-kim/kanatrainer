import { effect, signal, Signal, untracked } from '@angular/core';

/**
 * NFKC folds full-width romaji (ｓｈｉ) and the ideographic space to ASCII, and half-width
 * katakana to full-width; katakana then folds to hiragana, so a kana answer matches either way.
 */
export const normalizeAnswer = (input: string): string =>
  input
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\u30A1-\u30F6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

export interface QuizEngineConfig<T> {
  pool: Signal<T[]>;
  keyOf: (item: T) => string;
  weightFor: (item: T) => number;
  recordResult: (item: T, correct: boolean) => void;
  /** How many most-recent draws are excluded from the next draw. */
  recentWindow: (poolSize: number) => number;
  /** Every accepted answer of an item, normalized; its romaji spellings by default. */
  answersOf?: (item: T) => string[];
}

/** Upper bound on remembered draws; windows larger than this are clamped. */
const MAX_HISTORY = 100;

/**
 * Weighted random quiz over a pool of items with accepted romaji spellings.
 * The constructor creates an `effect`, so it must run in an injection context.
 */
export class QuizEngine<T extends { romaji: string[] }> {
  private readonly _current = signal<T | null>(null);
  private readonly _score = signal(0);
  private readonly _streak = signal(0);
  private readonly _seen = signal(0);
  private history: string[] = [];

  readonly current = this._current.asReadonly();
  readonly score = this._score.asReadonly();
  readonly streak = this._streak.asReadonly();
  readonly seen = this._seen.asReadonly();

  constructor(private readonly config: QuizEngineConfig<T>) {
    // Depends only on the pool: `current` is read untracked, and next() only runs when the
    // item is missing or stale, so the signal write inside cannot re-trigger the effect.
    effect(() => {
      const pool = this.config.pool();
      untracked(() => {
        const item = this._current();
        if (pool.length === 0) {
          this.clear();
        } else if (!item || !pool.some((i) => this.config.keyOf(i) === this.config.keyOf(item))) {
          this.next();
        }
      });
    });
  }

  next(): void {
    const pool = this.config.pool();
    if (pool.length === 0) {
      this.clear();
      return;
    }
    const { keyOf } = this.config;
    const windowSize = Math.min(this.config.recentWindow(pool.length), MAX_HISTORY);
    const recent = new Set(windowSize > 0 ? this.history.slice(-windowSize) : []);
    let candidates = pool.filter((i) => !recent.has(keyOf(i)));
    if (candidates.length === 0) {
      const currentKey = this.currentKey();
      candidates = pool.filter((i) => keyOf(i) !== currentKey);
    }
    if (candidates.length === 0) {
      candidates = pool;
    }
    const picked = this.pickWeighted(candidates);
    this.history.push(keyOf(picked));
    if (this.history.length > MAX_HISTORY) {
      this.history = this.history.slice(-MAX_HISTORY);
    }
    this._current.set(picked);
  }

  check(input: string): boolean {
    const item = this._current();
    const answer = normalizeAnswer(input);
    return !!item && answer !== '' && this.answersOf(item).includes(answer);
  }

  /**
   * True when the input is correct and no other accepted spelling of the current item extends
   * it, so it can be auto-submitted while typing. For ん, 'n' waits: 'nn' is also accepted.
   */
  isFinalAnswer(input: string): boolean {
    const item = this._current();
    const answer = normalizeAnswer(input);
    return (
      !!item &&
      this.check(answer) &&
      !this.answersOf(item).some((r) => r !== answer && r.startsWith(answer))
    );
  }

  private answersOf(item: T): string[] {
    return this.config.answersOf?.(item) ?? item.romaji;
  }

  submit(input: string): boolean {
    const item = this._current();
    if (!item) {
      return false;
    }
    const correct = this.check(input);
    this.config.recordResult(item, correct);
    this._seen.update((n) => n + 1);
    if (correct) {
      this._score.update((n) => n + 1);
      this._streak.update((n) => n + 1);
    } else {
      this._streak.set(0);
    }
    this.next();
    return correct;
  }

  skip(): void {
    const item = this._current();
    if (!item) {
      return;
    }
    this.config.recordResult(item, false);
    this._streak.set(0);
    this._seen.update((n) => n + 1);
    this.next();
  }

  /** An emptied pool forgets its draws so a refilled one starts from the whole pool. */
  private clear(): void {
    this._current.set(null);
    this.history = [];
  }

  private currentKey(): string | undefined {
    const item = this._current();
    return item ? this.config.keyOf(item) : undefined;
  }

  private pickWeighted(candidates: T[]): T {
    const weights = candidates.map((i) => this.config.weightFor(i));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let threshold = Math.random() * total;
    for (let i = 0; i < candidates.length; i++) {
      threshold -= weights[i];
      if (threshold < 0) {
        return candidates[i];
      }
    }
    return candidates[candidates.length - 1];
  }
}
