import { TestBed } from '@angular/core/testing';

import { KANA_WORDS } from 'app/kana/constants/kana-words.constant';
import { Script } from 'app/kana/enums/script.enum';
import { KanaWordLevelSelectionService } from './kana-word-level-selection.service';

const KEY = 'kt.kana-word-levels';

describe('KanaWordLevelSelectionService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    localStorage.clear();
  });

  function create(): KanaWordLevelSelectionService {
    return TestBed.inject(KanaWordLevelSelectionService);
  }

  it('defaults to hiragana and katakana level 1', () => {
    const service = create();

    expect([...service.activeKeys()].sort()).toEqual(['hiragana:1', 'katakana:1']);
    expect(service.isActive(Script.Hiragana, 1)).toBe(true);
    expect(service.isActive(Script.Katakana, 1)).toBe(true);
    expect(service.isActive(Script.Hiragana, 2)).toBe(false);
  });

  it('carries over levels saved under the old kt.word-levels key', () => {
    localStorage.setItem('kt.word-levels', JSON.stringify(['hiragana:3']));

    const service = create();

    expect([...service.activeKeys()]).toEqual(['hiragana:3']);
    expect(localStorage.getItem('kt.word-levels')).toBeNull();
  });

  it('activePool is the union of active levels', () => {
    const service = create();

    service.toggle(Script.Hiragana, 2);

    const expected = KANA_WORDS.filter(
      (w) => w.script === Script.Hiragana && (w.level === 1 || w.level === 2),
    ).map((w) => w.key);
    const hiragana = service
      .activePool()
      .filter((w) => w.script === Script.Hiragana)
      .map((w) => w.key);
    expect(hiragana.sort()).toEqual(expected.sort());
  });

  it('toggle twice restores the previous state', () => {
    const service = create();

    service.toggle(Script.Hiragana, 3);
    service.toggle(Script.Hiragana, 3);

    expect(service.isActive(Script.Hiragana, 3)).toBe(false);
  });

  it('setAll(Katakana, false) leaves hiragana keys', () => {
    const service = create();
    service.setAll(Script.Katakana, true);

    service.setAll(Script.Katakana, false);

    expect([...service.activeKeys()]).toEqual(['hiragana:1']);
  });

  it('setAll(script, true) turns on every level of that script', () => {
    const service = create();

    service.setAll(Script.Katakana, true);

    expect([1, 2, 3, 4, 5].every((l) => service.isActive(Script.Katakana, l as 1))).toBe(true);
  });

  it('countFor returns the number of words of that script and level', () => {
    const service = create();

    expect(service.countFor(Script.Hiragana, 1)).toBe(
      KANA_WORDS.filter((w) => w.script === Script.Hiragana && w.level === 1).length,
    );
  });

  it.each([['not json{'], ['"nope"'], ['42'], ['null']])('falls back to defaults for %s', (raw) => {
    localStorage.setItem(KEY, raw);

    expect([...create().activeKeys()].sort()).toEqual(['hiragana:1', 'katakana:1']);
  });

  it('sanitises stored data', () => {
    localStorage.setItem(KEY, JSON.stringify(['hiragana:9', 'katakana:3', 7]));

    expect([...create().activeKeys()]).toEqual(['katakana:3']);
  });

  it('keeps an empty stored array', () => {
    localStorage.setItem(KEY, '[]');

    const service = create();

    expect(service.activeKeys().size).toBe(0);
    expect(service.activePool()).toEqual([]);
  });

  it('persists to kt.kana-word-levels', () => {
    const service = create();

    service.toggle(Script.Katakana, 4);
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(KEY) as string).sort()).toEqual([
      'hiragana:1',
      'katakana:1',
      'katakana:4',
    ]);
  });
});
