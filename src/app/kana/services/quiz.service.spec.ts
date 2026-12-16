import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { HIRAGANA } from 'app/kana/constants/datasets/hiragana.dataset';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { KanaSelectionService } from './kana-selection.service';
import { QuizService } from './quiz.service';
import { SrsStatsService } from './srs-stats.service';

describe('QuizService', () => {
  const make = (glyph: string, romaji: string[]): KanaChar => ({
    glyph,
    romaji,
    script: Script.Hiragana,
    row: KanaRow.Vowel,
  });
  const a = make('あ', ['a']);
  const shi = make('し', ['shi', 'si']);
  const ka = make('か', ['ka']);
  const n = make('ん', ['n', 'nn']);

  let pool: WritableSignal<KanaChar[]>;
  let stats: { weightFor: jest.Mock; recordResult: jest.Mock };

  function create(initial: KanaChar[]): QuizService {
    pool = signal(initial);
    stats = { weightFor: jest.fn().mockReturnValue(1), recordResult: jest.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: KanaSelectionService, useValue: { activePool: pool } },
        { provide: SrsStatsService, useValue: stats },
      ],
    });
    const service = TestBed.inject(QuizService);
    TestBed.tick();
    return service;
  }

  beforeEach(() => {
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('current is null when the pool is empty', () => {
    const service = create([]);

    expect(service.current()).toBeNull();
  });

  it('draws the first question from a non-empty pool without next()', () => {
    const service = create([a, ka]);

    expect([a, ka]).toContain(service.current()?.char);
  });

  it('redraws when the pool no longer contains the current char', () => {
    const service = create([a]);

    pool.set([ka]);
    TestBed.tick();

    expect(service.current()?.char).toBe(ka);
  });

  it('keeps the current question when the pool changes but still contains it', () => {
    const service = create([a]);
    const before = service.current();

    pool.set([a, ka]);
    TestBed.tick();

    expect(service.current()).toBe(before);
  });

  it('sets current to null when the pool is emptied', () => {
    const service = create([a]);

    pool.set([]);
    TestBed.tick();

    expect(service.current()).toBeNull();
  });

  it('check matches trimmed, case-insensitive input against any romaji', () => {
    const service = create([shi]);

    expect(service.check(' SHI ')).toBe(true);
    expect(service.check('si')).toBe(true);
  });

  it('check is false for wrong or empty input', () => {
    const service = create([shi]);

    expect(service.check('ka')).toBe(false);
    expect(service.check('   ')).toBe(false);
  });

  it('check accepts full-width romaji (NFKC-normalized)', () => {
    const service = create([shi]);

    expect(service.check('ｓｈｉ')).toBe(true);
    expect(service.check('　ＳＩ　')).toBe(true);
  });

  it('submit records full-width romaji as correct', () => {
    const service = create([shi]);

    const result = service.submit('ｓｈｉ');

    expect(result).toBe(true);
    expect(stats.recordResult).toHaveBeenCalledWith(shi, true);
  });

  it('isFinalAnswer is true for a correct answer that no other spelling extends', () => {
    const service = create([shi]);

    expect(service.isFinalAnswer('shi')).toBe(true);
    expect(service.isFinalAnswer('ＳＩ')).toBe(true);
    expect(service.isFinalAnswer('sh')).toBe(false);
    expect(service.isFinalAnswer('')).toBe(false);
  });

  it('isFinalAnswer waits when the answer is a strict prefix of another spelling', () => {
    const service = create([n]);

    expect(service.check('n')).toBe(true);
    expect(service.isFinalAnswer('n')).toBe(false);
    expect(service.isFinalAnswer('nn')).toBe(true);
  });

  it('isFinalAnswer is false with no current question', () => {
    const service = create([]);

    expect(service.isFinalAnswer('a')).toBe(false);
  });

  it('check does not advance', () => {
    const service = create([a, ka]);
    const before = service.current();

    service.check('zzz');

    expect(service.current()).toBe(before);
  });

  it('submit correct increments score, streak, seen and records true', () => {
    const service = create([a]);

    const result = service.submit('a');

    expect(result).toBe(true);
    expect(service.score()).toBe(1);
    expect(service.streak()).toBe(1);
    expect(service.seen()).toBe(1);
    expect(stats.recordResult).toHaveBeenCalledWith(a, true);
  });

  it('submit wrong resets streak, keeps score, increments seen, records false', () => {
    const service = create([a]);
    service.submit('a');

    const result = service.submit('x');

    expect(result).toBe(false);
    expect(service.score()).toBe(1);
    expect(service.streak()).toBe(0);
    expect(service.seen()).toBe(2);
    expect(stats.recordResult).toHaveBeenLastCalledWith(a, false);
  });

  it('skip records a miss, resets streak, increments seen and advances', () => {
    const service = create([a, ka]);
    const first = service.current()!.char;
    service.submit(first.romaji[0]);

    const skipped = service.current()!.char;
    service.skip();

    expect(stats.recordResult).toHaveBeenLastCalledWith(skipped, false);
    expect(service.streak()).toBe(0);
    expect(service.seen()).toBe(2);
    expect(service.current()?.char).not.toBe(skipped);
  });

  it('with a null current, check/submit/skip are safe no-ops', () => {
    const service = create([]);

    expect(service.check('a')).toBe(false);
    expect(service.submit('a')).toBe(false);
    service.skip();

    expect(stats.recordResult).not.toHaveBeenCalled();
    expect(service.score()).toBe(0);
    expect(service.streak()).toBe(0);
    expect(service.seen()).toBe(0);
  });

  it('next with a single-char pool returns that char', () => {
    const service = create([a]);

    service.next();
    service.next();

    expect(service.current()?.char).toBe(a);
  });

  it('never repeats the same char consecutively with a 2-char pool', () => {
    const service = create([a, ka]);

    for (let i = 0; i < 50; i++) {
      const before = service.current()?.char;
      service.next();
      expect(service.current()?.char).not.toBe(before);
    }
  });

  it('SRS weighting influences the draw', () => {
    const service = create([a, ka]);
    stats.weightFor.mockImplementation((c: KanaChar) => (c === ka ? 1_000_000 : 0.001));
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    pool.set([a, ka, shi]);
    TestBed.tick();

    service.next();
    const first = service.current()?.char;
    service.next();
    const second = service.current()?.char;

    expect([first, second]).toContain(ka);
    expect([first, second].filter((c) => c !== ka)).toHaveLength(1);
  });

  it('accepts ja as a final answer and dya as correct for ぢゃ', () => {
    const dya = HIRAGANA.find((c) => c.glyph === 'ぢゃ') as KanaChar;
    const service = create([dya]);

    expect(service.isFinalAnswer('ja')).toBe(true);
    expect(service.check('dya')).toBe(true);
    expect(service.isFinalAnswer('j')).toBe(false);
  });
});
