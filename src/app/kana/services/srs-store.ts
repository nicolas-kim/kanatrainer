import { effect, inject, signal, Signal, WritableSignal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { SrsStat } from 'app/kana/models/srs-stat.model';

const ZERO: SrsStat = { seen: 0, correct: 0 };
const WEIGHT_FLOOR = 0.05;

/**
 * Draw weight = FLOOR + (1 - smoothedAccuracy), smoothedAccuracy = (correct + 1) / (seen + 2).
 * Laplace smoothing keeps seen = 0 finite (accuracy 0.5) and makes weight fall as correct
 * answers accumulate; FLOOR keeps mastered items strictly positive so they still appear.
 */
export const srsWeight = (stat: SrsStat): number =>
  WEIGHT_FLOOR + 1 - (stat.correct + 1) / (stat.seen + 2);

/** Keeps entries with non-negative integer seen/correct and correct <= seen; drops the rest. */
function sanitize(raw: unknown): Record<string, SrsStat> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const result: Record<string, SrsStat> = {};
  for (const [key, value] of Object.entries(raw)) {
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
      result[key] = { seen: seen as number, correct: correct as number };
    }
  }
  return result;
}

/** Persisted per-item answer stats. Subclasses are DI-created (uses inject). */
export abstract class SrsStore<T> {
  private readonly storage = inject(LocalStorageService);
  private readonly _stats: WritableSignal<Record<string, SrsStat>>;

  /** Key -> stat for every item answered at least once. */
  readonly stats: Signal<Record<string, SrsStat>>;

  protected constructor(
    private readonly storageKey: string,
    private readonly keyOf: (item: T) => string,
  ) {
    this._stats = signal<Record<string, SrsStat>>(
      sanitize(this.storage.read<unknown>(storageKey, null)),
    );
    this.stats = this._stats.asReadonly();

    effect(() => {
      const stats = this._stats();
      if (Object.keys(stats).length === 0) {
        this.storage.remove(this.storageKey);
      } else {
        this.storage.write<Record<string, SrsStat>>(this.storageKey, stats);
      }
    });
  }

  recordResult(item: T, correct: boolean): void {
    const key = this.keyOf(item);
    const current = this.statFor(item);
    this._stats.update((stats) => ({
      ...stats,
      [key]: {
        seen: current.seen + 1,
        correct: current.correct + (correct ? 1 : 0),
      },
    }));
  }

  statFor(item: T): SrsStat {
    return this._stats()[this.keyOf(item)] ?? ZERO;
  }

  weightFor(item: T): number {
    return srsWeight(this.statFor(item));
  }

  reset(): void {
    this._stats.set({});
    this.storage.remove(this.storageKey);
  }
}
