import { HttpClient } from '@angular/common/http';
import { Injectable, Signal, computed, inject, signal, untracked } from '@angular/core';
import {
  JLPT_LEVELS,
  JlptLevel,
  KanjiEntriesFile,
  KanjiEntryData,
  KanjiIndexFile,
  KanjiLessonData,
  KanjiLevelFile,
} from '../models/kanji-data.model';
import { KanjiQuestion, LevelStatus } from '../models/kanji-question.model';
import { spellingsOf, tokenize } from '../utils/kana-word-reading.util';

const BASE = 'assets/kanji';

const needsLoad = (status: LevelStatus): boolean => status === 'idle' || status === 'error';

@Injectable({ providedIn: 'root' })
export class KanjiDataService {
  private readonly http = inject(HttpClient);

  private readonly lessonsState = signal<KanjiLessonData[]>([]);
  private readonly lessonsStatus = signal<LevelStatus>('idle');
  private readonly entriesState = signal<Map<string, KanjiEntryData>>(new Map());
  private readonly entriesStatus = signal<LevelStatus>('idle');
  private readonly statuses = signal<Partial<Record<JlptLevel, LevelStatus>>>({});
  private readonly files = signal<Partial<Record<JlptLevel, KanjiLevelFile>>>({});

  readonly lessons: Signal<KanjiLessonData[]> = this.lessonsState.asReadonly();

  /** index.json and entries.json together: ready once both are, error if either failed */
  readonly indexStatus: Signal<LevelStatus> = computed(() => {
    const both = [this.lessonsStatus(), this.entriesStatus()];
    if (both.includes('error')) {
      return 'error';
    }
    if (both.every((s) => s === 'ready')) {
      return 'ready';
    }
    return both.every((s) => s === 'idle') ? 'idle' : 'loading';
  });

  private readonly lessonOf = computed(
    () => new Map(this.lessonsState().flatMap((l) => l.kanji.map((k) => [k, l.lesson] as const))),
  );

  /** questions of every loaded level, always in N5 to N1 order */
  readonly questions: Signal<KanjiQuestion[]> = computed(() => {
    const files = this.files();
    const lessonOf = this.lessonOf();
    return JLPT_LEVELS.flatMap((level) => {
      const file = files[level];
      return file ? this.buildQuestions(file, lessonOf) : [];
    });
  });

  levelStatus(level: JlptLevel): LevelStatus {
    return this.statuses()[level] ?? 'idle';
  }

  /** The kanji's entry, whatever its level and whether that level is loaded. */
  entry(glyph: string): KanjiEntryData | undefined {
    return this.entriesState().get(glyph);
  }

  /** Loads index.json and entries.json, each unless it is loading or loaded. */
  loadIndex(): void {
    if (needsLoad(untracked(() => this.lessonsStatus()))) {
      this.lessonsStatus.set('loading');
      this.http.get<KanjiIndexFile>(`${BASE}/index.json`).subscribe({
        next: (index) => {
          if (!Array.isArray(index?.lessons)) {
            this.lessonsStatus.set('error');
            return;
          }
          this.lessonsState.set(index.lessons);
          this.lessonsStatus.set('ready');
        },
        error: () => this.lessonsStatus.set('error'),
      });
    }
    if (needsLoad(untracked(() => this.entriesStatus()))) {
      this.entriesStatus.set('loading');
      this.http.get<KanjiEntriesFile>(`${BASE}/entries.json`).subscribe({
        next: (file) => {
          if (!Array.isArray(file?.kanji)) {
            this.entriesStatus.set('error');
            return;
          }
          this.entriesState.set(new Map(file.kanji.map((entry) => [entry.glyph, entry])));
          this.entriesStatus.set('ready');
        },
        error: () => this.entriesStatus.set('error'),
      });
    }
  }

  ensureLevel(level: JlptLevel): void {
    if (!needsLoad(untracked(() => this.levelStatus(level)))) {
      return;
    }
    this.setStatus(level, 'loading');
    this.http.get<KanjiLevelFile>(`${BASE}/n${level}.json`).subscribe({
      next: (file) => {
        if (!Array.isArray(file?.questions)) {
          this.setStatus(level, 'error');
          return;
        }
        this.files.update((files) => ({ ...files, [level]: file }));
        this.setStatus(level, 'ready');
      },
      error: () => this.setStatus(level, 'error'),
    });
  }

  private setStatus(level: JlptLevel, status: LevelStatus): void {
    this.statuses.update((statuses) => ({ ...statuses, [level]: status }));
  }

  /** `lesson` is 0 until index.json is loaded, or for a kanji in no lesson. */
  private buildQuestions(file: KanjiLevelFile, lessonOf: Map<string, number>): KanjiQuestion[] {
    return file.questions.map((question) => ({
      ...question,
      level: file.level,
      lesson: lessonOf.get(question.kanji) ?? 0,
      romaji: [...new Set(question.readings.flatMap((reading) => spellingsOf(tokenize(reading))))],
    }));
  }
}
