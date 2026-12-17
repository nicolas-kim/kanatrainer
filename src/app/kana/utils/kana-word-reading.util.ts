import { KanaWordScript } from 'app/kana/constants/kana-word-levels.constant';
import { HIRAGANA } from 'app/kana/constants/datasets/hiragana.dataset';
import { KATAKANA } from 'app/kana/constants/datasets/katakana.dataset';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { KanaWordFeature } from 'app/kana/enums/kana-word-feature.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { KanaWord, KanaWordEntry, KanaWordToken } from 'app/kana/models/kana-word.model';

const GLYPHS = new Map<string, KanaChar>([...HIRAGANA, ...KATAKANA].map((c) => [c.glyph, c]));

const DAKUTEN_ROWS = new Set<KanaRow>([
  KanaRow.G,
  KanaRow.Z,
  KanaRow.D,
  KanaRow.B,
  KanaRow.P,
  KanaRow.GY,
  KanaRow.JY,
  KanaRow.DY,
  KanaRow.BY,
  KanaRow.PY,
]);

const YOON_ROWS = new Set<KanaRow>([
  KanaRow.KY,
  KanaRow.SY,
  KanaRow.TY,
  KanaRow.NY,
  KanaRow.HY,
  KanaRow.MY,
  KanaRow.RY,
  KanaRow.GY,
  KanaRow.JY,
  KanaRow.DY,
  KanaRow.BY,
  KanaRow.PY,
]);

const SOKUON = new Set(['っ', 'ッ']);
const LONG_MARK = 'ー';

export function tokenize(kana: string): KanaWordToken[] {
  const chars = [...kana];
  const tokens: KanaWordToken[] = [];
  let i = 0;
  while (i < chars.length) {
    const two = chars.slice(i, i + 2).join('');
    const pair = chars.length - i >= 2 ? GLYPHS.get(two) : undefined;
    if (pair) {
      tokens.push({ kind: 'char', char: pair });
      i += 2;
      continue;
    }
    const one = chars[i];
    const single = GLYPHS.get(one);
    if (single) {
      tokens.push({ kind: 'char', char: single });
    } else if (SOKUON.has(one)) {
      tokens.push({ kind: 'sokuon' });
    } else if (one === LONG_MARK) {
      tokens.push({ kind: 'long' });
    } else {
      throw new Error(`Unknown kana "${one}" in "${kana}"`);
    }
    i += 1;
  }
  return tokens;
}

const dedupe = (values: string[]): string[] => [...new Set(values)];

function firstSpelling(token: KanaWordToken | undefined): string {
  return token?.kind === 'char' ? token.char.romaji[0] : '';
}

function nSpellings(next: KanaWordToken | undefined): string[] {
  if (!next) {
    return ['n'];
  }
  if (next.kind === 'char' && /^[aiueoy]/.test(next.char.romaji[0])) {
    return ["n'", 'nn'];
  }
  return ['n', 'nn', "n'"];
}

export function spellingsOf(tokens: KanaWordToken[]): string[] {
  const slots: string[][] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const next = tokens[i + 1];
    if (token.kind === 'char') {
      slots.push(token.char.row === KanaRow.NN ? nSpellings(next) : token.char.romaji);
    } else if (token.kind === 'sokuon') {
      if (next?.kind !== 'char') {
        throw new Error('Sokuon must be followed by a kana character');
      }
      const following = next.char.romaji;
      if (/^[aiueo]/.test(following[0])) {
        throw new Error('Sokuon cannot precede a vowel');
      }
      const options: string[] = [];
      for (const s of following) {
        if (s.startsWith('ch')) {
          options.push('t' + s);
        }
        options.push(s[0] + s);
      }
      slots.push(dedupe(options));
      i++;
    } else {
      const v = firstSpelling(tokens[i - 1]).slice(-1);
      if (!/[aiueo]/.test(v)) {
        throw new Error('Long vowel mark must follow a kana ending in a vowel');
      }
      slots.push(dedupe([v, '-']));
    }
  }
  return slots.reduce<string[]>(
    (acc, options) => dedupe(acc.flatMap((a) => options.map((o) => a + o))),
    [''],
  );
}

export function featuresOf(tokens: KanaWordToken[]): Set<KanaWordFeature> {
  const features = new Set<KanaWordFeature>();
  for (const token of tokens) {
    if (token.kind === 'sokuon') {
      features.add(KanaWordFeature.Sokuon);
    } else if (token.kind === 'long') {
      features.add(KanaWordFeature.LongVowel);
    } else {
      if (DAKUTEN_ROWS.has(token.char.row)) {
        features.add(KanaWordFeature.Dakuten);
      }
      if (YOON_ROWS.has(token.char.row)) {
        features.add(KanaWordFeature.Yoon);
      }
      if (token.char.row === KanaRow.Extended) {
        features.add(KanaWordFeature.Extended);
      }
    }
  }
  return features;
}

export function toKanaWord(entry: KanaWordEntry, script: KanaWordScript): KanaWord {
  const tokens = tokenize(entry.kana);
  return {
    ...entry,
    script,
    key: `${script}:${entry.kana}`,
    tokens,
    romaji: spellingsOf(tokens),
  };
}
