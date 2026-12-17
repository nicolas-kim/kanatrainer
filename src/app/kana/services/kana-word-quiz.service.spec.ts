import { TestBed } from '@angular/core/testing';

import { Script } from 'app/kana/enums/script.enum';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { KanaWordLevelSelectionService } from './kana-word-level-selection.service';
import { KanaWordQuizService } from './kana-word-quiz.service';

describe('KanaWordQuizService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    localStorage.clear();
  });

  function create(
    script: Script.Hiragana | Script.Katakana,
    level: 1 | 2 | 3 | 4 | 5,
  ): KanaWordQuizService {
    const selection = TestBed.inject(KanaWordLevelSelectionService);
    selection.activeKeys.set(new Set([`${script}:${level}`]));
    const quiz = TestBed.inject(KanaWordQuizService);
    TestBed.tick();
    return quiz;
  }

  it('submit sets last with the answered word', () => {
    const quiz = create(Script.Hiragana, 1);
    const first = quiz.current() as KanaWord;

    expect(quiz.submit(first.romaji[0])).toBe(true);
    expect(quiz.last()).toEqual({ word: first, correct: true });

    const second = quiz.current() as KanaWord;
    expect(quiz.submit('zzzz')).toBe(false);
    expect(quiz.last()).toEqual({ word: second, correct: false });
  });

  it('skip sets last as incorrect', () => {
    const quiz = create(Script.Hiragana, 1);
    const first = quiz.current() as KanaWord;

    quiz.skip();

    expect(quiz.last()).toEqual({ word: first, correct: false });
  });

  it('accepts IME long-vowel dashes and full-width input', () => {
    const quiz = create(Script.Katakana, 3);
    for (let i = 0; i < 5000 && quiz.current()?.kana !== 'コーヒー'; i++) {
      quiz.skip();
    }
    expect(quiz.current()?.kana).toBe('コーヒー');

    expect(quiz.check('ko-hi-')).toBe(true);
    expect(quiz.check('ＫＯＯＨＩＩ')).toBe(true);
  });

  it('does not repeat a word within the last 10 draws', () => {
    const quiz = create(Script.Hiragana, 1);
    const keys = [(quiz.current() as KanaWord).key];

    for (let i = 0; i < 30; i++) {
      quiz.skip();
      keys.push((quiz.current() as KanaWord).key);
    }

    for (let i = 0; i < keys.length; i++) {
      const window = keys.slice(i, i + 11);
      expect(new Set(window).size).toBe(window.length);
    }
  });
});
