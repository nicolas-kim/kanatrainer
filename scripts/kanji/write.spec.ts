import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type {
  KanjiEntriesFile,
  KanjiIndexFile,
  KanjiLevelFile,
} from 'app/kana/models/kanji-data.model';
import { serialize, writeOutput } from './write';

describe('write', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'kanji-write-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('serializes deterministically with a trailing newline', () => {
    const value = { b: 1, a: [1, 2], c: { z: 1, y: 2 } };
    expect(serialize(value)).toBe(serialize(value));
    expect(serialize(value)).toBe('{"b":1,"a":[1,2],"c":{"z":1,"y":2}}\n');
  });

  it('writes the index, entries and level files, licence and sources', () => {
    const versions = { tatoeba: '2026-12-01', 'jmdict-simplified': '3.6.1', 'kanji-data': 'abc' };
    const index: KanjiIndexFile = { version: 1, sources: versions, lessons: [] };
    const entries: KanjiEntriesFile = {
      version: 1,
      kanji: [{ glyph: '日', level: 5, meanings: ['day'], onyomi: [], kunyomi: [], strokes: 4 }],
    };
    const levels: KanjiLevelFile[] = ([5, 4, 3, 2, 1] as const).map((level) => ({
      version: 1,
      level,
      questions: [],
    }));
    writeOutput(dir, index, entries, levels, versions);

    expect(readdirSync(dir).sort()).toEqual(
      [
        'LICENSE',
        'SOURCES.md',
        'entries.json',
        'index.json',
        'n1.json',
        'n2.json',
        'n3.json',
        'n4.json',
        'n5.json',
      ].sort(),
    );
    const sources = readFileSync(join(dir, 'SOURCES.md'), 'utf8');
    for (const s of [
      'CC BY-SA 4.0',
      'CC BY 2.0 FR',
      'Jonathan Waller',
      'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
      '3.6.1',
    ]) {
      expect(sources).toContain(s);
    }
    expect(JSON.parse(readFileSync(join(dir, 'n5.json'), 'utf8')).level).toBe(5);
    expect(JSON.parse(readFileSync(join(dir, 'entries.json'), 'utf8'))).toEqual(entries);
    expect(readFileSync(join(dir, 'LICENSE'), 'utf8')).toContain('entries.json');
  });

  it('names every source in the licence and credits owner-less sentences', () => {
    writeOutput(dir, { version: 1, sources: {}, lessons: [] }, { version: 1, kanji: [] }, [], {});
    const licence = readFileSync(join(dir, 'LICENSE'), 'utf8');
    for (const s of [
      'EDRDG',
      'CC BY-SA 4.0',
      'jmdict-simplified',
      'Tatoeba',
      'CC BY 2.0 FR',
      'Jonathan Waller',
      'davidluzgouveia/kanji-data',
    ]) {
      expect(licence).toContain(s);
    }
    expect(licence).not.toMatch(/CC BY 4\.0/);
    const sources = readFileSync(join(dir, 'SOURCES.md'), 'utf8');
    expect(sources).toContain('when the sentence has an owner');
    expect(sources).toContain('Tatoeba contributors');
  });
});
