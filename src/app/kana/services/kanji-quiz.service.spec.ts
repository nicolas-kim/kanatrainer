import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  KanjiEntriesFile,
  KanjiIndexFile,
  KanjiLevelFile,
  KanjiQuestionData,
} from 'app/kana/models/kanji-data.model';
import { KanjiLessonSelectionService } from './kanji-lesson-selection.service';
import { KanjiQuizService } from './kanji-quiz.service';
import { KanjiStatsService } from './kanji-stats.service';

const question = (kanji: string, n: number, reading: string): KanjiQuestionData => ({
  id: `${kanji}:${n}`,
  kanji,
  kind: 'sentence',
  text: `${kanji}${n}`,
  target: [0, 1],
  readings: [reading],
  word: kanji,
  wordReading: reading,
  gloss: ['x'],
});

const INDEX: KanjiIndexFile = {
  version: 1,
  sources: {},
  lessons: [
    { level: 5, lesson: 1, kanji: ['人'], questionCount: 3 },
    { level: 5, lesson: 2, kanji: ['日'], questionCount: 1 },
    { level: 4, lesson: 1, kanji: ['会'], questionCount: 2 },
  ],
};

const ENTRIES: KanjiEntriesFile = { version: 1, kanji: [] };

const N5: KanjiLevelFile = {
  version: 1,
  level: 5,
  questions: [
    question('人', 1, 'ひと'),
    question('人', 2, 'じん'),
    question('人', 3, 'にん'),
    question('日', 1, 'ひ'),
  ],
};

const N4: KanjiLevelFile = {
  version: 1,
  level: 4,
  questions: [question('会', 1, 'かい'), question('会', 2, 'あ')],
};

describe('KanjiQuizService', () => {
  let http: HttpTestingController;
  let selection: KanjiLessonSelectionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    selection = TestBed.inject(KanjiLessonSelectionService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  function load(): KanjiQuizService {
    const quiz = TestBed.inject(KanjiQuizService);
    TestBed.tick();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    http.expectOne('assets/kanji/n5.json').flush(N5);
    TestBed.tick();
    return quiz;
  }

  it('adds questions when a level finishes loading', () => {
    const quiz = TestBed.inject(KanjiQuizService);
    TestBed.tick();
    expect(quiz.current()).toBeNull();

    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    http.expectOne('assets/kanji/n5.json').flush(N5);
    TestBed.tick();

    expect(quiz.current()).not.toBeNull();
    expect(quiz.current()?.kanji).toBe('人');
  });

  it('keeps the current card while another level loads', () => {
    const quiz = load();
    const before = quiz.current()?.id;
    expect(before).toBeDefined();

    selection.toggle(4, 1);
    TestBed.tick();
    expect(quiz.current()?.id).toBe(before);

    http.expectOne('assets/kanji/n4.json').flush(N4);
    TestBed.tick();

    expect(quiz.current()?.id).toBe(before);
    expect(selection.activePool().map((q) => q.id)).toEqual([
      '人:1',
      '人:2',
      '人:3',
      '会:1',
      '会:2',
    ]);
  });

  it('records results per kanji', () => {
    const quiz = load();
    const stats = TestBed.inject(KanjiStatsService);

    quiz.skip();
    quiz.skip();

    expect(stats.stats()['人'].seen).toBe(2);
  });

  it('submit and skip set last with the answered question', () => {
    const quiz = load();
    const first = quiz.current();

    expect(quiz.submit(first?.romaji[0] ?? '')).toBe(true);
    expect(quiz.last()).toEqual({ question: first, correct: true });

    const second = quiz.current();
    quiz.skip();
    expect(quiz.last()).toEqual({ question: second, correct: false });
  });

  it('accepts the reading typed in hiragana or katakana as well as romaji', () => {
    const quiz = load();
    const reading = quiz.current()?.readings[0] ?? '';
    const katakana = [...reading].map((c) => String.fromCharCode(c.charCodeAt(0) + 0x60)).join('');

    expect(quiz.check(reading)).toBe(true);
    expect(quiz.check(katakana)).toBe(true);
    expect(quiz.check(quiz.current()?.romaji[0] ?? '')).toBe(true);
    expect(quiz.check('ん')).toBe(false);
  });

  it('splits a kanji weight across its questions', () => {
    const quiz = load();
    const stats = TestBed.inject(KanjiStatsService);
    // 人 has 3 questions, so each draws at a third of its SRS weight; 日 has one question
    const engine = (
      quiz as unknown as { engine: { config: { weightFor: (q: unknown) => number } } }
    ).engine.config;
    const pool = selection.activePool();
    const jin = pool.find((q) => q.id === '人:1');
    expect(jin).toBeDefined();

    // pool only holds lesson 1 (人): split by 3
    expect(engine.weightFor(jin)).toBeCloseTo(stats.weightFor({ kanji: '人' }) / 3);

    selection.toggle(5, 2);
    TestBed.tick();
    const hi = selection.activePool().find((q) => q.id === '日:1');
    expect(engine.weightFor(hi)).toBeCloseTo(stats.weightFor({ kanji: '日' }));
  });

  it('deselecting every lesson empties the pool', () => {
    const quiz = load();
    expect(quiz.current()).not.toBeNull();

    selection.activeKeys.set(new Set());
    TestBed.tick();

    expect(selection.activePool()).toEqual([]);
    expect(quiz.current()).toBeNull();
  });
});
