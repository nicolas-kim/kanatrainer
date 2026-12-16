import { TestBed } from '@angular/core/testing';

import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaSelectionService } from './kana-selection.service';

const KEY = 'kt.selection';

describe('KanaSelectionService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    localStorage.clear();
  });

  function create(): KanaSelectionService {
    return TestBed.inject(KanaSelectionService);
  }

  const defaultGlyphs = KANA_ROW_GROUPS.filter((g) => g.defaultOn).flatMap((g) =>
    g.chars.map((c) => c.glyph),
  );

  it('defaults the pool to every defaultOn group across both scripts', () => {
    const service = create();

    expect(service.activePool().map((c) => c.glyph)).toEqual(defaultGlyphs);
    expect(service.isActive(Script.Hiragana, KanaRow.K)).toBe(true);
    expect(service.isActive(Script.Katakana, KanaRow.K)).toBe(true);
    expect(service.isActive(Script.Katakana, KanaRow.Extended)).toBe(false);
  });

  it('toggleRow off removes exactly that row chars from the pool', () => {
    const service = create();
    const before = service.activePool().length;
    const kCount = KANA_ROW_GROUPS.find((g) => g.script === Script.Hiragana && g.row === KanaRow.K)!
      .chars.length;

    service.toggleRow(Script.Hiragana, KanaRow.K);

    const pool = service.activePool();
    expect(pool.length).toBe(before - kCount);
    expect(pool.some((c) => c.script === Script.Hiragana && c.row === KanaRow.K)).toBe(false);
    expect(service.isActive(Script.Hiragana, KanaRow.K)).toBe(false);
    expect(service.isActive(Script.Katakana, KanaRow.K)).toBe(true);
  });

  it('only the hiragana vowel row yields the five vowels', () => {
    const service = create();

    service.activeRowKeys.set(new Set([`${Script.Hiragana}:${KanaRow.Vowel}`]));

    expect(service.activePool().map((c) => c.glyph)).toEqual(['あ', 'い', 'う', 'え', 'お']);
  });

  it('pool is unified across scripts', () => {
    const service = create();

    service.activeRowKeys.set(
      new Set([`${Script.Hiragana}:${KanaRow.Vowel}`, `${Script.Katakana}:${KanaRow.Vowel}`]),
    );

    expect(service.activePool().map((c) => c.script)).toEqual(
      expect.arrayContaining([Script.Hiragana, Script.Katakana]),
    );
    expect(service.activePool()).toHaveLength(10);
  });

  it('setRow(true) twice is idempotent and setRow(false) removes', () => {
    const service = create();

    service.setRow(Script.Katakana, KanaRow.Extended, true);
    service.setRow(Script.Katakana, KanaRow.Extended, true);
    const withExtended = service.activePool().length;
    service.setRow(Script.Katakana, KanaRow.Extended, false);

    expect(withExtended).toBe(
      defaultGlyphs.length + KANA_ROW_GROUPS.find((g) => g.row === KanaRow.Extended)!.chars.length,
    );
    expect(service.isActive(Script.Katakana, KanaRow.Extended)).toBe(false);
    expect(service.activePool()).toHaveLength(defaultGlyphs.length);
  });

  it('setRows(script, true) turns on every row of that script only, including Extended', () => {
    const service = create();
    service.activeRowKeys.set(new Set());

    service.setRows(Script.Katakana, true);

    const katakanaRows = KANA_ROW_GROUPS.filter((g) => g.script === Script.Katakana);
    expect(katakanaRows.every((g) => service.isActive(g.script, g.row))).toBe(true);
    expect(service.isActive(Script.Katakana, KanaRow.Extended)).toBe(true);
    expect(service.activePool().every((c) => c.script === Script.Katakana)).toBe(true);
    expect(service.activePool()).toHaveLength(katakanaRows.flatMap((g) => g.chars).length);
  });

  it('setRows(script, false) turns off that script only', () => {
    const service = create();

    service.setRows(Script.Hiragana, false);

    expect(service.activePool().some((c) => c.script === Script.Hiragana)).toBe(false);
    expect(service.isActive(Script.Katakana, KanaRow.K)).toBe(true);
  });

  it('setRows persists the new selection', () => {
    const service = create();

    service.setRows(Script.Hiragana, false);
    service.setRows(Script.Katakana, false);
    TestBed.tick();

    expect(localStorage.getItem(KEY)).toBe('[]');
  });

  it('persists as a string array and round-trips', () => {
    const first = create();
    first.activeRowKeys.set(new Set([`${Script.Hiragana}:${KanaRow.S}`]));
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(KEY) as string)).toEqual(['hiragana:s']);

    TestBed.resetTestingModule();
    const second = create();

    expect([...second.activeRowKeys()]).toEqual(['hiragana:s']);
  });

  it('preserves an empty stored array (user unchecked everything)', () => {
    localStorage.setItem(KEY, '[]');

    const service = create();
    TestBed.tick();

    expect(service.activeRowKeys().size).toBe(0);
    expect(service.activePool()).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe('[]');
  });

  it('preserves emptiness across reload after unchecking everything', () => {
    const first = create();
    first.activeRowKeys.set(new Set());
    TestBed.tick();

    TestBed.resetTestingModule();
    const second = create();

    expect(second.activePool()).toEqual([]);
  });

  it.each([['not json{'], ['42'], ['null'], ['"str"'], ['{"a":1}']])(
    'falls back to defaults for stored %s',
    (raw) => {
      localStorage.setItem(KEY, raw);

      const service = create();

      expect(service.activePool().map((c) => c.glyph)).toEqual(defaultGlyphs);
    },
  );

  it('drops unknown and non-string entries', () => {
    localStorage.setItem(KEY, JSON.stringify(['hiragana:k', 'bogus:zz', 7, null, 'hiragana:s']));

    const service = create();

    expect([...service.activeRowKeys()].sort()).toEqual(['hiragana:k', 'hiragana:s']);
  });

  it('turns the dy row on for fresh users', () => {
    const service = create();

    expect(service.isActive(Script.Hiragana, KanaRow.DY)).toBe(true);
    expect(service.isActive(Script.Katakana, KanaRow.DY)).toBe(true);
  });

  it('leaves the dy row off for a saved selection that predates it', () => {
    localStorage.setItem(KEY, JSON.stringify(['hiragana:k']));

    const service = create();

    expect(service.isActive(Script.Hiragana, KanaRow.DY)).toBe(false);
    expect(service.isActive(Script.Hiragana, KanaRow.K)).toBe(true);
  });
});
