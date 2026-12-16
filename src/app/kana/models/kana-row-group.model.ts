import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';

export interface KanaRowGroup {
  row: KanaRow;
  script: Script;
  /** ngx-translate key, format `kana.rows.<KanaRow value>`. */
  labelKey: string;
  chars: KanaChar[];
  defaultOn: boolean;
}
