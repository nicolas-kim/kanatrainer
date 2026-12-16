import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import {
  WORD_LEVELS,
  WORD_SCRIPTS,
  WordLevel,
  WordScript,
} from 'app/kana/constants/word-levels.constant';
import { WORDS } from 'app/kana/constants/words.constant';
import { Word } from 'app/kana/models/word.model';

const STORAGE_KEY = 'kt.word-levels';

const levelKey = (script: WordScript, level: WordLevel): string => `${script}:${level}`;

const KNOWN_KEYS = new Set(
  WORD_SCRIPTS.flatMap((script) => WORD_LEVELS.map((level) => levelKey(script, level))),
);

const defaultKeys = (): Set<string> => new Set(WORD_SCRIPTS.map((script) => levelKey(script, 1)));

/** Non-array -> defaults. Array -> known keys only; an empty array is a valid user choice. */
function sanitize(raw: unknown): Set<string> {
  if (!Array.isArray(raw)) {
    return defaultKeys();
  }
  return new Set(raw.filter((k): k is string => typeof k === 'string' && KNOWN_KEYS.has(k)));
}

@Injectable({ providedIn: 'root' })
export class WordLevelSelectionService {
  private readonly storage = inject(LocalStorageService);

  readonly activeKeys = signal<Set<string>>(
    sanitize(this.storage.read<unknown>(STORAGE_KEY, null)),
  );

  readonly activePool = computed<Word[]>(() => {
    const keys = this.activeKeys();
    return WORDS.filter((w) => keys.has(levelKey(w.script, w.level)));
  });

  constructor() {
    effect(() => {
      this.storage.write<string[]>(STORAGE_KEY, [...this.activeKeys()]);
    });
  }

  isActive(script: WordScript, level: WordLevel): boolean {
    return this.activeKeys().has(levelKey(script, level));
  }

  toggle(script: WordScript, level: WordLevel): void {
    const key = levelKey(script, level);
    const next = new Set(this.activeKeys());
    if (!next.delete(key)) {
      next.add(key);
    }
    this.activeKeys.set(next);
  }

  /** Turns every level of one script on or off, leaving the other script as-is. */
  setAll(script: WordScript, on: boolean): void {
    const next = new Set(this.activeKeys());
    for (const level of WORD_LEVELS) {
      if (on) {
        next.add(levelKey(script, level));
      } else {
        next.delete(levelKey(script, level));
      }
    }
    this.activeKeys.set(next);
  }

  countFor(script: WordScript, level: WordLevel): number {
    return WORDS.filter((w) => w.script === script && w.level === level).length;
  }
}
