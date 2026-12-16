import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';

const row = (kanaRow: KanaRow, entries: [string, ...string[]][]): KanaChar[] =>
  entries.map(([glyph, ...romaji]) => ({ glyph, romaji, script: Script.Hiragana, row: kanaRow }));

export const HIRAGANA: KanaChar[] = [
  ...row(KanaRow.Vowel, [
    ['あ', 'a'],
    ['い', 'i'],
    ['う', 'u'],
    ['え', 'e'],
    ['お', 'o'],
  ]),
  ...row(KanaRow.K, [
    ['か', 'ka'],
    ['き', 'ki'],
    ['く', 'ku'],
    ['け', 'ke'],
    ['こ', 'ko'],
  ]),
  ...row(KanaRow.S, [
    ['さ', 'sa'],
    ['し', 'shi', 'si'],
    ['す', 'su'],
    ['せ', 'se'],
    ['そ', 'so'],
  ]),
  ...row(KanaRow.T, [
    ['た', 'ta'],
    ['ち', 'chi', 'ti'],
    ['つ', 'tsu', 'tu'],
    ['て', 'te'],
    ['と', 'to'],
  ]),
  ...row(KanaRow.N, [
    ['な', 'na'],
    ['に', 'ni'],
    ['ぬ', 'nu'],
    ['ね', 'ne'],
    ['の', 'no'],
  ]),
  ...row(KanaRow.H, [
    ['は', 'ha'],
    ['ひ', 'hi'],
    ['ふ', 'fu', 'hu'],
    ['へ', 'he'],
    ['ほ', 'ho'],
  ]),
  ...row(KanaRow.M, [
    ['ま', 'ma'],
    ['み', 'mi'],
    ['む', 'mu'],
    ['め', 'me'],
    ['も', 'mo'],
  ]),
  ...row(KanaRow.Y, [
    ['や', 'ya'],
    ['ゆ', 'yu'],
    ['よ', 'yo'],
  ]),
  ...row(KanaRow.R, [
    ['ら', 'ra'],
    ['り', 'ri'],
    ['る', 'ru'],
    ['れ', 're'],
    ['ろ', 'ro'],
  ]),
  ...row(KanaRow.W, [
    ['わ', 'wa'],
    ['を', 'wo', 'o'],
  ]),
  ...row(KanaRow.NN, [['ん', 'n', 'nn']]),
  ...row(KanaRow.G, [
    ['が', 'ga'],
    ['ぎ', 'gi'],
    ['ぐ', 'gu'],
    ['げ', 'ge'],
    ['ご', 'go'],
  ]),
  ...row(KanaRow.Z, [
    ['ざ', 'za'],
    ['じ', 'ji', 'zi'],
    ['ず', 'zu'],
    ['ぜ', 'ze'],
    ['ぞ', 'zo'],
  ]),
  ...row(KanaRow.D, [
    ['だ', 'da'],
    ['ぢ', 'ji', 'di'],
    ['づ', 'zu', 'du'],
    ['で', 'de'],
    ['ど', 'do'],
  ]),
  ...row(KanaRow.B, [
    ['ば', 'ba'],
    ['び', 'bi'],
    ['ぶ', 'bu'],
    ['べ', 'be'],
    ['ぼ', 'bo'],
  ]),
  ...row(KanaRow.P, [
    ['ぱ', 'pa'],
    ['ぴ', 'pi'],
    ['ぷ', 'pu'],
    ['ぺ', 'pe'],
    ['ぽ', 'po'],
  ]),
  ...row(KanaRow.KY, [
    ['きゃ', 'kya'],
    ['きゅ', 'kyu'],
    ['きょ', 'kyo'],
  ]),
  ...row(KanaRow.SY, [
    ['しゃ', 'sha', 'sya'],
    ['しゅ', 'shu', 'syu'],
    ['しょ', 'sho', 'syo'],
  ]),
  ...row(KanaRow.TY, [
    ['ちゃ', 'cha', 'tya', 'cya'],
    ['ちゅ', 'chu', 'tyu', 'cyu'],
    ['ちょ', 'cho', 'tyo', 'cyo'],
  ]),
  ...row(KanaRow.NY, [
    ['にゃ', 'nya'],
    ['にゅ', 'nyu'],
    ['にょ', 'nyo'],
  ]),
  ...row(KanaRow.HY, [
    ['ひゃ', 'hya'],
    ['ひゅ', 'hyu'],
    ['ひょ', 'hyo'],
  ]),
  ...row(KanaRow.MY, [
    ['みゃ', 'mya'],
    ['みゅ', 'myu'],
    ['みょ', 'myo'],
  ]),
  ...row(KanaRow.RY, [
    ['りゃ', 'rya'],
    ['りゅ', 'ryu'],
    ['りょ', 'ryo'],
  ]),
  ...row(KanaRow.GY, [
    ['ぎゃ', 'gya'],
    ['ぎゅ', 'gyu'],
    ['ぎょ', 'gyo'],
  ]),
  ...row(KanaRow.JY, [
    ['じゃ', 'ja', 'zya', 'jya'],
    ['じゅ', 'ju', 'zyu', 'jyu'],
    ['じょ', 'jo', 'zyo', 'jyo'],
  ]),
  ...row(KanaRow.DY, [
    ['ぢゃ', 'ja', 'dya'],
    ['ぢゅ', 'ju', 'dyu'],
    ['ぢょ', 'jo', 'dyo'],
  ]),
  ...row(KanaRow.BY, [
    ['びゃ', 'bya'],
    ['びゅ', 'byu'],
    ['びょ', 'byo'],
  ]),
  ...row(KanaRow.PY, [
    ['ぴゃ', 'pya'],
    ['ぴゅ', 'pyu'],
    ['ぴょ', 'pyo'],
  ]),
];
