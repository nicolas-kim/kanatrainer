import { TestBed } from '@angular/core/testing';

import { KanaChar } from 'app/kana/models/kana-char.model';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { SrsStatsService } from './srs-stats.service';

const KEY = 'kt.stats';

describe('SrsStatsService', () => {
  const a: KanaChar = { glyph: 'あ', romaji: ['a'], script: Script.Hiragana, row: KanaRow.Vowel };
  const b: KanaChar = { glyph: 'い', romaji: ['i'], script: Script.Hiragana, row: KanaRow.Vowel };

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    localStorage.clear();
  });

  function create(): SrsStatsService {
    return TestBed.inject(SrsStatsService);
  }

  function record(service: SrsStatsService, char: KanaChar, correct: boolean, times: number): void {
    for (let i = 0; i < times; i++) {
      service.recordResult(char, correct);
    }
  }

  it('statFor returns a zeroed default for an unseen char', () => {
    expect(create().statFor(a)).toEqual({ seen: 0, correct: 0 });
  });

  it('recordResult increments seen always and correct only on true', () => {
    const service = create();

    service.recordResult(a, true);
    service.recordResult(a, false);
    service.recordResult(a, true);

    expect(service.statFor(a)).toEqual({ seen: 3, correct: 2 });
    expect(service.stats()[a.glyph]).toEqual({ seen: 3, correct: 2 });
  });

  it('replaces the stats record on every update', () => {
    const service = create();
    const before = service.stats();

    service.recordResult(a, true);

    expect(service.stats()).not.toBe(before);
    expect(before).toEqual({});
  });

  it('weights a new char as finite and above a correct-heavy char', () => {
    const service = create();
    record(service, b, true, 10);

    const fresh = service.weightFor(a);

    expect(Number.isFinite(fresh)).toBe(true);
    expect(fresh).toBeGreaterThan(service.weightFor(b));
  });

  it('weights a repeatedly-wrong char above a correctly-answered one', () => {
    const service = create();
    record(service, a, false, 5);
    record(service, b, true, 5);

    expect(service.weightFor(a)).toBeGreaterThan(service.weightFor(b));
  });

  it('weight decreases as a char is answered correctly more often', () => {
    const service = create();
    service.recordResult(a, true);
    const early = service.weightFor(a);
    record(service, a, true, 9);

    expect(service.weightFor(a)).toBeLessThan(early);
  });

  it.each([
    [0, 0],
    [1000, 1000],
    [1000, 0],
    [1, 1],
  ])('weight is finite and strictly positive for seen=%i correct=%i', (seen, correct) => {
    localStorage.setItem(KEY, JSON.stringify({ [a.glyph]: { seen, correct } }));

    const weight = create().weightFor(a);

    expect(Number.isFinite(weight)).toBe(true);
    expect(weight).toBeGreaterThan(0);
  });

  it('persists and round-trips', () => {
    const first = create();
    first.recordResult(a, true);
    first.recordResult(a, false);
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(KEY) as string)).toEqual({
      [a.glyph]: { seen: 2, correct: 1 },
    });

    TestBed.resetTestingModule();

    expect(create().statFor(a)).toEqual({ seen: 2, correct: 1 });
  });

  it('reset zeroes everything and clears storage', () => {
    const service = create();
    service.recordResult(a, true);
    TestBed.tick();

    service.reset();
    TestBed.tick();

    expect(service.stats()).toEqual({});
    expect(service.statFor(a)).toEqual({ seen: 0, correct: 0 });
    const stored = localStorage.getItem(KEY);
    expect(stored === null || stored === '{}').toBe(true);
  });

  it.each([['not json{'], ['42'], ['null'], ['"str"'], ['[1,2]']])(
    'falls back to an empty map for stored %s',
    (raw) => {
      localStorage.setItem(KEY, raw);

      expect(create().stats()).toEqual({});
    },
  );

  it('keeps valid entries and drops invalid ones individually', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        [a.glyph]: { seen: 4, correct: 3 },
        bad1: { seen: 1, correct: 2 },
        bad2: { seen: -1, correct: 0 },
        bad3: { seen: 1.5, correct: 1 },
        bad4: 'x',
        bad5: null,
        bad6: { seen: 2 },
      }),
    );

    expect(create().stats()).toEqual({ [a.glyph]: { seen: 4, correct: 3 } });
  });
});
