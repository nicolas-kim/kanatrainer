import fixture from '../__fixtures__/kanjidic2.json';
import { parseKanjidic } from './kanjidic';

describe('parseKanjidic', () => {
  const map = parseKanjidic(fixture);

  it('extracts readings, meanings and strokes', () => {
    const 人 = map.get('人')!;
    expect(人.onyomi).toEqual(['ジン', 'ニン']);
    expect(人.kunyomi).toContain('ひと');
    expect(人.meanings).toContain('person');
    expect(人.strokes).toBe(2);
  });

  it('carries no other KANJIDIC2 field', () => {
    expect(Object.keys(map.get('人')!)).toEqual([
      'meanings',
      'onyomi',
      'kunyomi',
      'strokes',
      'frequency',
    ]);
  });

  it('tolerates a missing readingMeaning and frequency', () => {
    const info = map.get('〆')!;
    expect(info.meanings).toEqual([]);
    expect(info.frequency).toBeNull();
  });
});
