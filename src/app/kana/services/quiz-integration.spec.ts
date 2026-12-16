import { TestBed } from '@angular/core/testing';

import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { KanaSelectionService } from './kana-selection.service';
import { QuizService } from './quiz.service';
import { SrsStatsService } from './srs-stats.service';

/** Real QuizService + KanaSelectionService + SrsStatsService over jsdom localStorage. */
describe('Quiz integration', () => {
  let quiz: QuizService;
  let selection: KanaSelectionService;
  let stats: SrsStatsService;

  const onlyRow = (script: Script, row: KanaRow): void => {
    selection.setRows(Script.Hiragana, false);
    selection.setRows(Script.Katakana, false);
    selection.setRow(script, row, true);
    TestBed.tick();
  };
  const currentChar = (): KanaChar => {
    const char = quiz.current()?.char;
    if (!char) {
      throw new Error('expected a current question');
    }
    return char;
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    quiz = TestBed.inject(QuizService);
    selection = TestBed.inject(KanaSelectionService);
    stats = TestBed.inject(SrsStatsService);
    TestBed.tick();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('redraws the current question inside the newly selected rows', () => {
    onlyRow(Script.Hiragana, KanaRow.Vowel);

    expect(['あ', 'い', 'う', 'え', 'お']).toContain(currentChar().glyph);

    onlyRow(Script.Katakana, KanaRow.K);

    expect(['カ', 'キ', 'ク', 'ケ', 'コ']).toContain(currentChar().glyph);
  });

  it('records a correct answer, persists it and lowers that char weight', () => {
    onlyRow(Script.Hiragana, KanaRow.Vowel);
    const char = currentChar();
    const before = stats.weightFor(char);

    const correct = quiz.submit(char.romaji[0]);
    TestBed.tick();

    expect(correct).toBe(true);
    expect(stats.statFor(char)).toEqual({ seen: 1, correct: 1 });
    expect(stats.weightFor(char)).toBeLessThan(before);
    expect(JSON.parse(localStorage.getItem('kt.stats') as string)).toEqual({
      [char.glyph]: { seen: 1, correct: 1 },
    });
    expect(quiz.score()).toBe(1);
  });

  it('records a miss and raises that char weight', () => {
    onlyRow(Script.Hiragana, KanaRow.Vowel);
    const char = currentChar();
    const before = stats.weightFor(char);

    const correct = quiz.submit('xyz');

    expect(correct).toBe(false);
    expect(stats.statFor(char)).toEqual({ seen: 1, correct: 0 });
    expect(stats.weightFor(char)).toBeGreaterThan(before);
  });

  it('empties the quiz when every row is turned off', () => {
    selection.setRows(Script.Hiragana, false);
    selection.setRows(Script.Katakana, false);
    TestBed.tick();

    expect(quiz.current()).toBeNull();
    expect(localStorage.getItem('kt.selection')).toBe('[]');
  });
});
