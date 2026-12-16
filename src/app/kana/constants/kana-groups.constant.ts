import { HIRAGANA } from 'app/kana/constants/datasets/hiragana.dataset';
import { KATAKANA } from 'app/kana/constants/datasets/katakana.dataset';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { KanaRowGroup } from 'app/kana/models/kana-row-group.model';

/** Groups chars by script+row, preserving dataset order (hiragana first, textbook row order). */
const buildGroups = (chars: KanaChar[]): KanaRowGroup[] => {
  const groups = new Map<string, KanaRowGroup>();
  for (const char of chars) {
    const key = `${char.script}:${char.row}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        row: char.row,
        script: char.script,
        labelKey: `kana.rows.${char.row}`,
        chars: [],
        defaultOn: char.row !== KanaRow.Extended,
      };
      groups.set(key, group);
    }
    group.chars.push(char);
  }
  return [...groups.values()];
};

export const KANA_ROW_GROUPS: KanaRowGroup[] = buildGroups([...HIRAGANA, ...KATAKANA]);
