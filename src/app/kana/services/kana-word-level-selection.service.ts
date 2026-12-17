import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import {
  KANA_WORD_LEVELS,
  KANA_WORD_SCRIPTS,
  KanaWordLevel,
  KanaWordScript,
} from 'app/kana/constants/kana-word-levels.constant';
import { KANA_WORDS } from 'app/kana/constants/kana-words.constant';
import { KanaWord } from 'app/kana/models/kana-word.model';

const STORAGE_KEY = 'kt.kana-word-levels';
/** Key before the Words page became Kana words. */
const LEGACY_STORAGE_KEY = 'kt.word-levels';

const levelKey = (script: KanaWordScript, level: KanaWordLevel): string => `${script}:${level}`;

const KNOWN_KEYS = new Set(
  KANA_WORD_SCRIPTS.flatMap((script) => KANA_WORD_LEVELS.map((level) => levelKey(script, level))),
);

const defaultKeys = (): Set<string> =>
  new Set(KANA_WORD_SCRIPTS.map((script) => levelKey(script, 1)));

/** Non-array -> defaults. Array -> known keys only; an empty array is a valid user choice. */
function sanitize(raw: unknown): Set<string> {
  if (!Array.isArray(raw)) {
    return defaultKeys();
  }
  return new Set(raw.filter((k): k is string => typeof k === 'string' && KNOWN_KEYS.has(k)));
}

@Injectable({ providedIn: 'root' })
export class KanaWordLevelSelectionService {
  private readonly storage = inject(LocalStorageService);

  readonly activeKeys = signal<Set<string>>(sanitize(this.readStored()));

  readonly activePool = computed<KanaWord[]>(() => {
    const keys = this.activeKeys();
    return KANA_WORDS.filter((w) => keys.has(levelKey(w.script, w.level)));
  });

  constructor() {
    effect(() => {
      this.storage.write<string[]>(STORAGE_KEY, [...this.activeKeys()]);
    });
  }

  isActive(script: KanaWordScript, level: KanaWordLevel): boolean {
    return this.activeKeys().has(levelKey(script, level));
  }

  toggle(script: KanaWordScript, level: KanaWordLevel): void {
    const key = levelKey(script, level);
    const next = new Set(this.activeKeys());
    if (!next.delete(key)) {
      next.add(key);
    }
    this.activeKeys.set(next);
  }

  /** Turns every level of one script on or off, leaving the other script as-is. */
  setAll(script: KanaWordScript, on: boolean): void {
    const next = new Set(this.activeKeys());
    for (const level of KANA_WORD_LEVELS) {
      if (on) {
        next.add(levelKey(script, level));
      } else {
        next.delete(levelKey(script, level));
      }
    }
    this.activeKeys.set(next);
  }

  countFor(script: KanaWordScript, level: KanaWordLevel): number {
    return KANA_WORDS.filter((w) => w.script === script && w.level === level).length;
  }

  private readStored(): unknown {
    this.storage.renameKey(LEGACY_STORAGE_KEY, STORAGE_KEY);
    return this.storage.read<unknown>(STORAGE_KEY, null);
  }
}
