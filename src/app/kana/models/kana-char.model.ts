import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';

export interface KanaChar {
  glyph: string;
  /** Non-empty set of accepted lowercase spellings (Hepburn, Kunrei, Nihon-shiki). */
  romaji: string[];
  script: Script;
  row: KanaRow;
}
