import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { KanjiEntriesFile, KanjiIndexFile, KanjiLevelFile } from '../models/kanji-data.model';
import { KanjiDataService } from './kanji-data.service';

const INDEX: KanjiIndexFile = {
  version: 1,
  sources: {},
  lessons: [{ level: 5, lesson: 1, kanji: ['今'], questionCount: 1 }],
};

const ENTRIES: KanjiEntriesFile = {
  version: 1,
  kanji: [
    { glyph: '今', level: 5, meanings: ['now'], onyomi: ['こん'], kunyomi: ['いま'], strokes: 4 },
    {
      glyph: '学',
      level: 4,
      meanings: ['study'],
      onyomi: ['がく'],
      kunyomi: ['まな.ぶ'],
      strokes: 8,
    },
  ],
};

const N5: KanjiLevelFile = {
  version: 1,
  level: 5,
  questions: [
    {
      id: '今:alone',
      kanji: '今',
      kind: 'alone',
      text: '今日',
      target: [0, 2],
      readings: ['きょう', 'こんにち'],
      word: '今日',
      wordReading: 'きょう',
      gloss: ['today'],
    },
  ],
};

const N4: KanjiLevelFile = {
  version: 1,
  level: 4,
  questions: [
    {
      id: '学:alone',
      kanji: '学',
      kind: 'alone',
      text: '学',
      target: [0, 1],
      readings: ['がく'],
      word: '学',
      wordReading: 'がく',
      gloss: ['study'],
    },
  ],
};

describe('KanjiDataService', () => {
  let service: KanjiDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(KanjiDataService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the index and the kanji entries once', () => {
    expect(service.lessons()).toEqual([]);
    expect(service.indexStatus()).toBe('idle');
    service.loadIndex();
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    expect(service.indexStatus()).toBe('loading');
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    expect(service.indexStatus()).toBe('ready');
    expect(service.lessons()).toEqual(INDEX.lessons);
    service.loadIndex();
  });

  it('retries the index after an error', () => {
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush('x', { status: 500, statusText: 'err' });
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    expect(service.indexStatus()).toBe('error');
    service.loadIndex();
    http.expectNone('assets/kanji/entries.json');
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    expect(service.indexStatus()).toBe('ready');
  });

  it('reports an error when the kanji entries fail, and retries only them', () => {
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush('x', { status: 500, statusText: 'err' });
    expect(service.indexStatus()).toBe('error');
    service.loadIndex();
    http.expectNone('assets/kanji/index.json');
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    expect(service.indexStatus()).toBe('ready');
  });

  it('knows the entry of a kanji of any level without loading its level', () => {
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    expect(service.entry('学')?.meanings).toEqual(['study']);
    expect(service.entry('今')?.level).toBe(5);
    expect(service.entry('x')).toBeUndefined();
    expect(service.levelStatus(4)).toBe('idle');
  });

  it('fetches a level only once', () => {
    service.ensureLevel(5);
    service.ensureLevel(5);
    expect(service.levelStatus(5)).toBe('loading');
    http.expectOne('assets/kanji/n5.json').flush(N5);
    expect(service.levelStatus(5)).toBe('ready');
    service.ensureLevel(5);
  });

  it('takes the lesson of a question from the index', () => {
    service.ensureLevel(5);
    http.expectOne('assets/kanji/n5.json').flush(N5);
    expect(service.questions()[0].lesson).toBe(0);
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    expect(service.questions()[0].lesson).toBe(1);
  });

  it('builds romaji for every reading', () => {
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    service.ensureLevel(5);
    http.expectOne('assets/kanji/n5.json').flush(N5);
    const [q] = service.questions();
    expect(q.level).toBe(5);
    expect(q.lesson).toBe(1);
    expect(q.romaji).toContain('kyou');
    expect(q.romaji).toContain('konnichi');
    expect(q.romaji[0]).toBe('kyou');
  });

  it('keeps questions in level order regardless of load order', () => {
    service.ensureLevel(4);
    service.ensureLevel(5);
    http.expectOne('assets/kanji/n4.json').flush(N4);
    http.expectOne('assets/kanji/n5.json').flush(N5);
    expect(service.questions().map((q) => q.level)).toEqual([5, 4]);
  });

  it('marks a level as error and retries', () => {
    service.ensureLevel(5);
    http.expectOne('assets/kanji/n5.json').flush('x', { status: 500, statusText: 'err' });
    expect(service.levelStatus(5)).toBe('error');
    service.ensureLevel(5);
    expect(service.levelStatus(5)).toBe('loading');
    http.expectOne('assets/kanji/n5.json').flush(N5);
    expect(service.levelStatus(5)).toBe('ready');
  });

  it('keeps questions of other loaded levels when one fails', () => {
    service.ensureLevel(5);
    service.ensureLevel(4);
    http.expectOne('assets/kanji/n5.json').flush(N5);
    http.expectOne('assets/kanji/n4.json').flush('x', { status: 500, statusText: 'err' });
    expect(service.levelStatus(4)).toBe('error');
    expect(service.questions().map((q) => q.id)).toEqual(['今:alone']);
  });

  it('is safe to call from an effect: a failure does not loop', () => {
    TestBed.runInInjectionContext(() =>
      effect(() => {
        service.loadIndex();
        service.ensureLevel(5);
      }),
    );
    TestBed.tick();
    http.expectOne('assets/kanji/index.json').flush('x', { status: 500, statusText: 'err' });
    http.expectOne('assets/kanji/entries.json').flush('x', { status: 500, statusText: 'err' });
    http.expectOne('assets/kanji/n5.json').flush('x', { status: 500, statusText: 'err' });
    TestBed.tick();
    http.expectNone('assets/kanji/index.json');
    http.expectNone('assets/kanji/entries.json');
    http.expectNone('assets/kanji/n5.json');
    expect(service.levelStatus(5)).toBe('error');
  });

  it('marks a malformed 200 body as error', () => {
    service.loadIndex();
    service.ensureLevel(5);
    http.expectOne('assets/kanji/index.json').flush({ version: 1 });
    http.expectOne('assets/kanji/entries.json').flush({ version: 1 });
    http.expectOne('assets/kanji/n5.json').flush(null);
    expect(service.indexStatus()).toBe('error');
    expect(service.levelStatus(5)).toBe('error');
    service.loadIndex();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/entries.json').flush(ENTRIES);
    expect(service.indexStatus()).toBe('ready');
  });
});
