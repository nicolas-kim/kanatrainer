import { KanaWordLevel, KanaWordScript } from 'app/kana/constants/kana-word-levels.constant';
import { Script } from 'app/kana/enums/script.enum';
import { KanaWordFeature } from 'app/kana/enums/kana-word-feature.enum';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { featuresOf } from './kana-word-reading.util';

interface Shape {
  tokens: number;
  features: Set<KanaWordFeature>;
}

/** Returns `null` when the shape passes, else the reason it fails. */
type Check = (shape: Shape) => string | null;

const ALL_FEATURES = Object.values(KanaWordFeature);
const { Dakuten, Yoon, Sokuon, LongVowel, Extended } = KanaWordFeature;

const requiresAny =
  (...required: KanaWordFeature[]): Check =>
  ({ features }) =>
    required.some((f) => features.has(f)) ? null : `needs ${required.join(' or ')}`;

const forbids =
  (...forbidden: KanaWordFeature[]): Check =>
  ({ features }) => {
    const found = forbidden.filter((f) => features.has(f));
    return found.length ? `must not have ${found.join(', ')}` : null;
  };

const tokensBetween =
  (min: number, max: number): Check =>
  ({ tokens }) =>
    tokens >= min && tokens <= max ? null : `needs ${min}–${max} tokens, has ${tokens}`;

const isHiraganaLevel5 = ({ tokens, features }: Shape): boolean =>
  tokens >= 5 && features.size >= 2;

const hiraganaLevel5: Check = (shape) =>
  isHiraganaLevel5(shape) ? null : 'needs ≥5 tokens and ≥2 feature kinds';

const notHiraganaLevel5: Check = (shape) =>
  isHiraganaLevel5(shape) ? '≥5 tokens with ≥2 feature kinds belongs in level 5' : null;

const katakanaLevel5: Check = ({ tokens, features }) =>
  features.has(Extended) || tokens >= 6 ? null : `needs ${Extended} or ≥6 tokens`;

const RULES: Record<KanaWordScript, Record<KanaWordLevel, Check[]>> = {
  [Script.Hiragana]: {
    1: [tokensBetween(2, 4), forbids(...ALL_FEATURES)],
    2: [requiresAny(Dakuten), forbids(Yoon, Sokuon), notHiraganaLevel5],
    3: [requiresAny(Yoon), forbids(Sokuon), notHiraganaLevel5],
    // Sokuon or a long vowel: hiragana long vowels are curated by hand, not detected.
    4: [notHiraganaLevel5],
    5: [hiraganaLevel5],
  },
  [Script.Katakana]: {
    1: [tokensBetween(2, 4), forbids(...ALL_FEATURES)],
    2: [requiresAny(Dakuten), forbids(LongVowel, Yoon, Sokuon, Extended), tokensBetween(1, 5)],
    3: [requiresAny(LongVowel), forbids(Yoon, Sokuon, Extended), tokensBetween(1, 5)],
    4: [requiresAny(Yoon, Sokuon), forbids(Extended), tokensBetween(1, 5)],
    5: [katakanaLevel5],
  },
};

/** `null` if the word fits its level, else a human-readable reason. */
export function levelViolation(word: KanaWord): string | null {
  const shape: Shape = { tokens: word.tokens.length, features: featuresOf(word.tokens) };
  const reasons = RULES[word.script][word.level]
    .map((check) => check(shape))
    .filter((reason): reason is string => reason !== null);
  return reasons.length ? reasons.join('; ') : null;
}
