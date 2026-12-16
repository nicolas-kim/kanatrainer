import { effect, inject, Injectable, signal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { SrsStat } from 'app/kana/models/srs-stat.model';

const STORAGE_KEY = 'kt.stats';
const ZERO: SrsStat = { seen: 0, correct: 0 };
const WEIGHT_FLOOR = 0.05;

/** Keeps entries with non-negative integer seen/correct and correct <= seen; drops the rest. */
function sanitize(raw: unknown): Record<string, SrsStat> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const result: Record<string, SrsStat> = {};
  for (const [glyph, value] of Object.entries(raw)) {
    if (typeof value !== 'object' || value === null) {
      continue;
    }
    const { seen, correct } = value as Record<string, unknown>;
    if (
      Number.isInteger(seen) &&
      Number.isInteger(correct) &&
      (correct as number) >= 0 &&
      (seen as number) >= (correct as number)
    ) {
      result[glyph] = { seen: seen as number, correct: correct as number };
    }
  }
  return result;
}

@Injectable({ providedIn: 'root' })
export class SrsStatsService {
  private readonly storage = inject(LocalStorageService);
  private readonly _stats = signal<Record<string, SrsStat>>(
    sanitize(this.storage.read<unknown>(STORAGE_KEY, null)),
  );

  /** Glyph -> stat for every char answered at least once. */
  readonly stats = this._stats.asReadonly();

  constructor() {
    effect(() => {
      const stats = this._stats();
      if (Object.keys(stats).length === 0) {
        this.storage.remove(STORAGE_KEY);
      } else {
        this.storage.write<Record<string, SrsStat>>(STORAGE_KEY, stats);
      }
    });
  }

  recordResult(char: KanaChar, correct: boolean): void {
    const current = this.statFor(char);
    this._stats.update((stats) => ({
      ...stats,
      [char.glyph]: {
        seen: current.seen + 1,
        correct: current.correct + (correct ? 1 : 0),
      },
    }));
  }

  statFor(char: KanaChar): SrsStat {
    return this._stats()[char.glyph] ?? ZERO;
  }

  /**
   * Draw weight = FLOOR + (1 - smoothedAccuracy), smoothedAccuracy = (correct + 1) / (seen + 2).
   * Laplace smoothing keeps seen = 0 finite (accuracy 0.5) and makes weight fall as correct
   * answers accumulate; FLOOR keeps mastered chars strictly positive so they still appear.
   */
  weightFor(char: KanaChar): number {
    const { seen, correct } = this.statFor(char);
    return WEIGHT_FLOOR + 1 - (correct + 1) / (seen + 2);
  }

  reset(): void {
    this._stats.set({});
    this.storage.remove(STORAGE_KEY);
  }
}
