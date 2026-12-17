import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  KanjiEntriesFile,
  KanjiIndexFile,
  KanjiLevelFile,
} from 'app/kana/models/kanji-data.model';

export function serialize(value: unknown): string {
  return JSON.stringify(value) + '\n';
}

const LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/legalcode';

const licenseText = (): string =>
  `The kanji data in this directory (index.json, entries.json, n1.json ... n5.json) is
published under the Creative Commons Attribution-ShareAlike 4.0 International licence
(CC BY-SA 4.0).

Legal code: ${LICENSE_URL}

It is derived from:
- KANJIDIC2 and JMdict (c) Electronic Dictionary Research and Development Group
  (EDRDG, CC BY-SA 4.0), read through the jmdict-simplified JSON releases
  (https://github.com/scriptin/jmdict-simplified, same data and licence);
- Tatoeba sentences, translations and furigana transcriptions (https://tatoeba.org,
  CC BY 2.0 FR);
- the JLPT kanji lists by Jonathan Waller (tanos.co.uk, CC BY), via
  https://github.com/davidluzgouveia/kanji-data.
See SOURCES.md for the complete list of sources, versions and links.
`;

const sourcesText = (versions: Record<string, string>): string => {
  const v = (key: string): string => versions[key] ?? 'unknown';
  return `# Sources of the kanji data

The generated data is published under CC BY-SA 4.0 (${LICENSE_URL}).

| Source | Used for | Licence | Version |
| --- | --- | --- | --- |
| [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) (EDRDG), via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | kanji meanings, readings, stroke counts, frequency | CC BY-SA 4.0 | jmdict-simplified ${v('jmdict-simplified')} |
| [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) (EDRDG), via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | target words, readings, English glosses | CC BY-SA 4.0 | jmdict-simplified ${v('jmdict-simplified')} |
| [Tatoeba](https://tatoeba.org) sentences, translations and transcriptions | example sentences, their translations and furigana | CC BY 2.0 FR | export of ${v('tatoeba')} |
| JLPT kanji lists by Jonathan Waller (tanos.co.uk), via [kanji-data](https://github.com/davidluzgouveia/kanji-data) | JLPT level of each kanji | CC BY | kanji-data commit ${v('kanji-data')} |

KANJIDIC2 and JMdict are the property of the Electronic Dictionary Research and
Development Group, and are used in conformance with the Group's licence
(https://www.edrdg.org/edrdg/licence.html).

Each sentence question credits its Tatoeba sentences: the Japanese and English
sentence ids are kept in the data, with the author's username
when the sentence has an owner ("Tatoeba contributors" otherwise). When a person wrote or
reviewed the furigana of a sentence, their username is kept and credited too; automatic
furigana have no author. The reading over the tested word comes from JMdict, not Tatoeba.
`;
};

export function writeOutput(
  dir: string,
  index: KanjiIndexFile,
  entries: KanjiEntriesFile,
  levels: KanjiLevelFile[],
  versions: Record<string, string>,
): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.json'), serialize(index));
  writeFileSync(join(dir, 'entries.json'), serialize(entries));
  for (const file of levels) writeFileSync(join(dir, `n${file.level}.json`), serialize(file));
  writeFileSync(join(dir, 'LICENSE'), licenseText());
  writeFileSync(join(dir, 'SOURCES.md'), sourcesText(versions));
}
