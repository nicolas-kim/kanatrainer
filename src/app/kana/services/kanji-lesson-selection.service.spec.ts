import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { KanjiIndexFile, KanjiLevelFile } from 'app/kana/models/kanji-data.model';
import { KanjiLessonSelectionService } from './kanji-lesson-selection.service';

const INDEX: KanjiIndexFile = {
  version: 1,
  sources: {},
  lessons: [
    { level: 5, lesson: 1, kanji: ['人'], questionCount: 1 },
    { level: 5, lesson: 2, kanji: ['日'], questionCount: 1 },
    { level: 4, lesson: 1, kanji: ['学'], questionCount: 1 },
  ],
};

const emptyLevel = (level: 4 | 5): KanjiLevelFile => ({
  version: 1,
  level,
  questions: [],
});

describe('KanjiLessonSelectionService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('defaults to N5 lesson 1', () => {
    const service = TestBed.inject(KanjiLessonSelectionService);
    expect([...service.activeKeys()]).toEqual(['n5:1']);
    expect(service.isActive(5, 1)).toBe(true);
    expect(service.isActive(5, 2)).toBe(false);
  });

  it('ignores unknown lesson keys', () => {
    localStorage.setItem('kt.kanji-lessons', JSON.stringify(['n5:99', 'x']));
    const service = TestBed.inject(KanjiLessonSelectionService);

    expect(() => TestBed.tick()).not.toThrow();
    expect(service.activePool()).toEqual([]);
    expect([...service.activeKeys()]).toEqual(['n5:99']);
  });

  it('keeps an empty selection', () => {
    localStorage.setItem('kt.kanji-lessons', JSON.stringify([]));
    const service = TestBed.inject(KanjiLessonSelectionService);
    TestBed.tick();

    expect(service.activeKeys().size).toBe(0);
    expect(JSON.parse(localStorage.getItem('kt.kanji-lessons') ?? 'null')).toEqual([]);
  });

  it('lists the levels of the active lessons, N5 first', () => {
    localStorage.setItem('kt.kanji-lessons', JSON.stringify(['n4:2', 'n5:1', 'n4:1']));
    const service = TestBed.inject(KanjiLessonSelectionService);
    expect(service.activeLevels()).toEqual([5, 4]);
    service.activeKeys.set(new Set());
    expect(service.activeLevels()).toEqual([]);
  });

  it('toggle flips a lesson', () => {
    const service = TestBed.inject(KanjiLessonSelectionService);
    service.toggle(5, 2);
    expect(service.isActive(5, 2)).toBe(true);
    service.toggle(5, 2);
    expect(service.isActive(5, 2)).toBe(false);
  });

  it('setLevel turns every lesson of one level on and off', () => {
    const service = TestBed.inject(KanjiLessonSelectionService);
    TestBed.tick();
    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/n5.json').flush(emptyLevel(5));

    service.setLevel(4, true);
    expect(service.isActive(4, 1)).toBe(true);
    service.setLevel(5, true);
    expect(service.isActive(5, 1)).toBe(true);
    expect(service.isActive(5, 2)).toBe(true);

    service.setLevel(5, false);
    expect(service.isActive(5, 1)).toBe(false);
    expect(service.isActive(5, 2)).toBe(false);
    expect(service.isActive(4, 1)).toBe(true);
  });

  it('requests the level of each active lesson', () => {
    localStorage.setItem('kt.kanji-lessons', JSON.stringify(['n5:1', 'n4:2']));
    TestBed.inject(KanjiLessonSelectionService);
    TestBed.tick();

    http.expectOne('assets/kanji/index.json').flush(INDEX);
    http.expectOne('assets/kanji/n5.json').flush(emptyLevel(5));
    http.expectOne('assets/kanji/n4.json').flush(emptyLevel(4));
    http.expectNone('assets/kanji/n3.json');
  });
});
