import { createReadStream, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import {
  JLPT_LEVELS,
  type KanjiEntryData,
  type KanjiEntriesFile,
  type KanjiIndexFile,
  type KanjiLessonData,
  type KanjiLevelFile,
  type KanjiQuestionData,
} from 'app/kana/models/kanji-data.model';
import { OUTPUT_DIR } from './config';
import { downloadSources } from './download';
import { buildFurigana } from './furigana';
import { buildLessons } from './lessons';
import { applyOverrides, readingOrderOf, type Overrides } from './overrides';
import { aloneQuestion, indexSentences, selectQuestions, type SelectContext } from './select';
import { parseJlpt } from './sources/jlpt';
import { parseJmdict } from './sources/jmdict';
import { parseKanjidic } from './sources/kanjidic';
import { parseLinks, parseSentences, parseTranscriptions } from './sources/tatoeba';
import { writeOutput } from './write';

/** Streams a file line by line, keeping only the lines accepted by `keep`. */
async function readLines(
  path: string,
  keep: (line: string) => boolean = () => true,
): Promise<string[]> {
  const lines: string[] = [];
  const rl = createInterface({ input: createReadStream(path, 'utf8'), crlfDelay: Infinity });
  for await (const line of rl) if (keep(line)) lines.push(line);
  return lines;
}

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

async function main(): Promise<void> {
  const offline = process.argv.includes('--offline');
  const src = await downloadSources({ offline });

  console.log('parsing sources');
  const levels = parseJlpt(readJson(src.kanjiData));
  const info = parseKanjidic(readJson(src.kanjidic));
  const dict = parseJmdict(readJson(src.jmdict));
  const jpn = parseSentences(await readLines(src.jpn));
  const links = parseLinks(await readLines(src.links, (l) => jpn.has(Number(l.split('\t')[0]))));
  const linkedEng = new Set([...links.values()].flat());
  const eng = parseSentences(
    await readLines(src.eng, (l) => linkedEng.has(Number(l.split('\t')[0]))),
  );

  const overrides = readJson(join(import.meta.dirname, 'overrides.json')) as Overrides;
  const ctx: SelectContext = {
    levels,
    dict,
    jpn,
    eng,
    links,
    byKanji: indexSentences(jpn),
    readingOrder: readingOrderOf(overrides),
  };
  // every kanji is in entries.json (meaning lookups), but only kanji with questions get a lesson
  const order = buildLessons(levels, info);
  const questionsOf = new Map<string, KanjiQuestionData[]>();
  for (const glyph of order.keys()) {
    questionsOf.set(
      glyph,
      applyOverrides(
        glyph,
        selectQuestions(glyph, ctx),
        aloneQuestion(glyph, dict),
        overrides,
        ctx,
      ),
    );
  }
  // furigana over the whole sentence: Tatoeba's transcription, our reading on the target
  const sentenceIds = new Set(
    [...questionsOf.values()].flat().flatMap((q) => (q.source ? [q.source.ja.id] : [])),
  );
  const transcriptions = parseTranscriptions(
    await readLines(src.transcriptions, (l) => sentenceIds.has(Number(l.split('\t')[0]))),
  );
  for (const q of [...questionsOf.values()].flat()) {
    if (q.kind !== 'sentence' || !q.source) continue;
    const transcription = transcriptions.get(q.source.ja.id);
    q.furigana = buildFurigana(q, transcription?.text);
    if (transcription?.author) q.source.furiganaBy = transcription.author;
  }

  const slots = buildLessons(
    new Map([...levels].filter(([glyph]) => (questionsOf.get(glyph)?.length ?? 0) > 0)),
    info,
  );

  const missingInfo: string[] = [];
  const zeroQuestions: string[] = [];
  const files: KanjiLevelFile[] = [];
  const lessons: KanjiLessonData[] = [];
  const kanji: KanjiEntryData[] = [];

  for (const level of JLPT_LEVELS) {
    const questions: KanjiQuestionData[] = [];
    const perLesson = new Map<number, KanjiLessonData>();

    for (const [glyph, { level: kanjiLevel }] of order) {
      if (kanjiLevel !== level) continue;
      const k = info.get(glyph);
      if (!k) missingInfo.push(glyph);
      const slot = slots.get(glyph);
      kanji.push({
        glyph,
        level,
        meanings: k?.meanings ?? [],
        onyomi: k?.onyomi ?? [],
        kunyomi: k?.kunyomi ?? [],
        strokes: k?.strokes ?? 0,
      });
      const own = questionsOf.get(glyph) ?? [];
      questions.push(...own);
      if (!slot) {
        zeroQuestions.push(glyph);
        continue;
      }

      const entry = perLesson.get(slot.lesson) ?? {
        level,
        lesson: slot.lesson,
        kanji: [],
        questionCount: 0,
      };
      entry.kanji.push(glyph);
      entry.questionCount += own.length;
      perLesson.set(slot.lesson, entry);
    }
    lessons.push(...[...perLesson.values()].sort((a, b) => a.lesson - b.lesson));
    files.push({ version: 1, level, questions });
  }

  const index: KanjiIndexFile = { version: 1, sources: src.versions, lessons };
  const entries: KanjiEntriesFile = { version: 1, kanji };
  writeOutput(OUTPUT_DIR, index, entries, files, src.versions);

  const size = (name: string): number => statSync(join(OUTPUT_DIR, name)).size;
  console.log('\nReport');
  for (const f of files) {
    const count = kanji.filter((k) => k.level === f.level).length;
    const lessonCount = lessons.filter((l) => l.level === f.level).length;
    console.log(
      `  N${f.level}: ${count} kanji, ${lessonCount} lessons, ${f.questions.length} questions, ` +
        `${size(`n${f.level}.json`)} bytes`,
    );
  }
  console.log(`  index.json: ${size('index.json')} bytes`);
  console.log(`  entries.json: ${size('entries.json')} bytes`);
  console.log(`  kanji without KANJIDIC entry (${missingInfo.length}): ${missingInfo.join(' ')}`);
  console.log(`  kanji with 0 questions (${zeroQuestions.length}): ${zeroQuestions.join(' ')}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
