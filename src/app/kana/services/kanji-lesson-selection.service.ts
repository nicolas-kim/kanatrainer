import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { JLPT_LEVELS, JlptLevel } from 'app/kana/models/kanji-data.model';
import { KanjiQuestion } from 'app/kana/models/kanji-question.model';
import { KanjiDataService } from './kanji-data.service';

const STORAGE_KEY = 'kt.kanji-lessons';
const KEY_PATTERN = /^n[1-5]:\d+$/;

export const lessonKey = (level: JlptLevel, lesson: number): string => `n${level}:${lesson}`;

const levelOfKey = (key: string): JlptLevel => Number(key[1]) as JlptLevel;

const defaultKeys = (): Set<string> => new Set([lessonKey(5, 1)]);

/** Non-array -> defaults. Array -> well-formed keys only; an empty array is a valid user choice. */
function sanitize(raw: unknown): Set<string> {
  if (!Array.isArray(raw)) {
    return defaultKeys();
  }
  return new Set(raw.filter((k): k is string => typeof k === 'string' && KEY_PATTERN.test(k)));
}

@Injectable({ providedIn: 'root' })
export class KanjiLessonSelectionService {
  private readonly storage = inject(LocalStorageService);
  private readonly data = inject(KanjiDataService);

  readonly activeKeys = signal<Set<string>>(
    sanitize(this.storage.read<unknown>(STORAGE_KEY, null)),
  );

  /** levels with at least one active lesson, N5 first */
  readonly activeLevels = computed<JlptLevel[]>(() => {
    const levels = new Set([...this.activeKeys()].map(levelOfKey));
    return JLPT_LEVELS.filter((level) => levels.has(level));
  });

  readonly activePool = computed<KanjiQuestion[]>(() => {
    const keys = this.activeKeys();
    return this.data.questions().filter((q) => keys.has(lessonKey(q.level, q.lesson)));
  });

  constructor() {
    effect(() => {
      this.storage.write<string[]>(STORAGE_KEY, [...this.activeKeys()]);
    });

    effect(() => {
      const levels = this.activeLevels();
      this.data.loadIndex();
      for (const level of levels) {
        this.data.ensureLevel(level);
      }
    });
  }

  isActive(level: JlptLevel, lesson: number): boolean {
    return this.activeKeys().has(lessonKey(level, lesson));
  }

  toggle(level: JlptLevel, lesson: number): void {
    const key = lessonKey(level, lesson);
    const next = new Set(this.activeKeys());
    if (!next.delete(key)) {
      next.add(key);
    }
    this.activeKeys.set(next);
  }

  /** Turns every lesson of one level on or off, leaving other levels as-is. */
  setLevel(level: JlptLevel, on: boolean): void {
    const next = new Set(this.activeKeys());
    for (const lesson of this.data.lessons().filter((l) => l.level === level)) {
      const key = lessonKey(level, lesson.lesson);
      if (on) {
        next.add(key);
      } else {
        next.delete(key);
      }
    }
    this.activeKeys.set(next);
  }
}
