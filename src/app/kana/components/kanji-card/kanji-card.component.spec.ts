import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { JlptLevel } from 'app/kana/models/kanji-data.model';
import { KanjiQuestion, LevelStatus } from 'app/kana/models/kanji-question.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { KanjiLessonSelectionService } from 'app/kana/services/kanji-lesson-selection.service';
import { KanjiQuizService } from 'app/kana/services/kanji-quiz.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanjiCardComponent } from './kanji-card.component';

const SENTENCE = {
  id: '今:1',
  kanji: '今',
  kind: 'sentence',
  text: '今日は雨です。',
  target: [0, 2],
  readings: ['きょう'],
  word: '今日',
  wordReading: 'きょう',
  gloss: ['today'],
  translation: 'It is raining today.',
  level: 5,
  lesson: 1,
  romaji: ['kyou'],
} as unknown as KanjiQuestion;

const ALONE = {
  ...SENTENCE,
  id: '雨:alone',
  kanji: '雨',
  kind: 'alone',
  text: '雨',
  target: [0, 1],
  readings: ['あめ'],
  romaji: ['ame'],
} as unknown as KanjiQuestion;

describe('KanjiCardComponent', () => {
  let fixture: ComponentFixture<KanjiCardComponent>;
  let current: ReturnType<typeof signal<KanjiQuestion | null>>;
  let last: ReturnType<typeof signal<{ question: KanjiQuestion; correct: boolean } | null>>;
  let quiz: { isFinalAnswer: jest.Mock; submit: jest.Mock; skip: jest.Mock };
  let activeLevels: ReturnType<typeof signal<JlptLevel[]>>;
  let indexStatus: ReturnType<typeof signal<LevelStatus>>;
  let statuses: ReturnType<typeof signal<Partial<Record<JlptLevel, LevelStatus>>>>;
  let kanjiFurigana: ReturnType<typeof signal<boolean>>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const input = (): HTMLTextAreaElement =>
    el().querySelector('.kanji-card__input') as HTMLTextAreaElement;

  beforeEach(() => {
    current = signal<KanjiQuestion | null>(SENTENCE);
    last = signal<{ question: KanjiQuestion; correct: boolean } | null>(null);
    quiz = {
      isFinalAnswer: jest.fn((v: string) => v === 'kyou'),
      submit: jest.fn(() => true),
      skip: jest.fn(),
    };
    activeLevels = signal<JlptLevel[]>([5]);
    indexStatus = signal<LevelStatus>('ready');
    statuses = signal<Partial<Record<JlptLevel, LevelStatus>>>({ 5: 'ready' });
    kanjiFurigana = signal(true);
    TestBed.configureTestingModule({
      imports: [KanjiCardComponent],
      providers: [
        provideTranslateService(),
        {
          provide: KanjiQuizService,
          useValue: { ...quiz, current, score: signal(3), streak: signal(2), last },
        },
        { provide: KanjiLessonSelectionService, useValue: { activeLevels } },
        {
          provide: KanjiDataService,
          useValue: {
            entry: () => undefined,
            indexStatus,
            levelStatus: (level: JlptLevel) => statuses()[level] ?? 'idle',
          },
        },
        {
          provide: SettingsService,
          useValue: { font: signal(KanaFont.NotoSerif), kanjiFurigana },
        },
      ],
    });
    fixture = TestBed.createComponent(KanjiCardComponent);
    fixture.detectChanges();
  });

  it('underlines the target in a sentence', () => {
    const target = el().querySelector('u.kanji-card__target');

    expect(target?.textContent).toBe('今日');
    expect(el().querySelector('.kanji-card__text')?.textContent?.trim()).toBe('今日は雨です。');
    expect(el().querySelector('.kanji-card__text')?.classList).toContain('kanji-fallback');
    expect(el().querySelector('.kanji-card__sheet--alone')).toBeNull();
  });

  describe('furigana on the other kanji', () => {
    // 雨 and 日 lie outside the target 朝, which has furigana of its own.
    const WITH_FURIGANA = {
      ...SENTENCE,
      id: '朝:2',
      kanji: '朝',
      text: '雨の朝は日が',
      target: [2, 3],
      readings: ['あさ'],
      furigana: [
        [0, 1, 'あめ'],
        [2, 3, 'あさ'],
        [4, 5, 'ひ'],
      ],
    } as unknown as KanjiQuestion;

    const rubies = (): string[] =>
      Array.from(el().querySelectorAll('.kanji-card__text ruby')).map(
        (r) => `${r.firstChild?.textContent}:${r.querySelector('rt')?.textContent}`,
      );

    beforeEach(() => {
      current.set(WITH_FURIGANA);
      fixture.detectChanges();
    });

    it('reads the kanji outside the target, never the target', () => {
      expect(rubies()).toEqual(['雨:あめ', '日:ひ']);
      expect(el().querySelector('u.kanji-card__target ruby')).toBeNull();
      expect(el().querySelector('u.kanji-card__target')?.textContent).toBe('朝');
    });

    it('keeps the sentence text whole', () => {
      const text = el().querySelector('.kanji-card__text') as HTMLElement;
      text.querySelectorAll('rt').forEach((rt) => rt.remove());

      expect(text.textContent?.replace(/\s/g, '')).toBe('雨の朝は日が');
    });

    it('leaves bare a kanji the target also has', () => {
      current.set({
        ...WITH_FURIGANA,
        text: '朝日の朝',
        target: [3, 4],
        furigana: [
          [0, 2, 'あさひ'],
          [3, 4, 'あさ'],
        ],
      } as unknown as KanjiQuestion);
      fixture.detectChanges();

      expect(rubies()).toEqual([]);
    });

    it('shows no furigana with the setting off', () => {
      kanjiFurigana.set(false);
      fixture.detectChanges();

      expect(rubies()).toEqual([]);
      expect(el().querySelector('.kanji-card__sheet--furigana')).toBeNull();
    });
  });

  it('shows a lone kanji without a sentence', () => {
    current.set(ALONE);
    fixture.detectChanges();

    expect(el().querySelector('u.kanji-card__target')).toBeNull();
    expect(el().querySelector('.kanji-card__alone')?.textContent).toBe('雨');
    expect(el().querySelector('.kanji-card__sheet--alone')).not.toBeNull();
  });

  it('submits a complete correct reading while typing', () => {
    input().value = 'kyou';
    input().dispatchEvent(new InputEvent('input'));
    fixture.detectChanges();

    expect(quiz.submit).toHaveBeenCalledWith('kyou');
    expect(input().value).toBe('');
  });

  it('ignores input while composing', () => {
    input().value = 'kyou';
    input().dispatchEvent(new InputEvent('input', { isComposing: true }));

    expect(quiz.submit).not.toHaveBeenCalled();
  });

  it('commits a wrong answer on Enter', () => {
    input().value = 'xx';
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    input().dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(true);
    expect(quiz.submit).toHaveBeenCalledWith('xx');
  });

  it('skips', () => {
    (el().querySelector('.kanji-card__skip') as HTMLElement).click();

    expect(quiz.skip).toHaveBeenCalled();
  });

  it('skips on Enter in an empty field', () => {
    input().value = '  ';
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    input().dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(true);
    expect(quiz.skip).toHaveBeenCalledTimes(1);
    expect(quiz.submit).not.toHaveBeenCalled();
  });

  it('does not skip on a held Enter', () => {
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, repeat: true }),
    );

    expect(quiz.skip).not.toHaveBeenCalled();
  });

  it('does not skip on Enter that confirms an IME composition', () => {
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, isComposing: true }),
    );

    expect(quiz.skip).not.toHaveBeenCalled();
  });

  it('shows the prompt for the kind of question', () => {
    const prompt = (): string => el().querySelector('.kanji-card__prompt')?.textContent ?? '';
    expect(prompt()).toContain('kanji.prompt');
    expect(prompt()).not.toContain('Alone');

    current.set(ALONE);
    fixture.detectChanges();

    expect(prompt()).toContain('kanji.promptAlone');
  });

  it('shows the meaning of the last answer, hides it when closed and refocuses', () => {
    last.set({ question: SENTENCE, correct: true });
    fixture.detectChanges();
    input().blur();

    expect(el().querySelector('kat-kanji-meaning')).not.toBeNull();
    (el().querySelector('.kanji-meaning__close') as HTMLElement).click();
    fixture.detectChanges();

    expect(el().querySelector('kat-kanji-meaning')).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it('shows the meaning again on the next answer', () => {
    last.set({ question: SENTENCE, correct: true });
    fixture.detectChanges();
    (el().querySelector('.kanji-meaning__close') as HTMLElement).click();
    fixture.detectChanges();

    last.set({ question: ALONE, correct: false });
    fixture.detectChanges();

    expect(el().querySelector('kat-kanji-meaning')).not.toBeNull();
  });

  describe('without a question', () => {
    const message = (): string => el().querySelector('.kanji-card__empty')?.textContent ?? '';

    beforeEach(() => current.set(null));

    it('asks to pick a lesson when none is selected', () => {
      activeLevels.set([]);
      fixture.detectChanges();

      expect(message()).toContain('kanji.emptyState');
      expect(input()).toBeNull();
    });

    it('asks to pick a lesson when the selected lessons have no questions', () => {
      fixture.detectChanges();

      expect(message()).toContain('kanji.emptyState');
    });

    it('says the questions are loading while an active level loads', () => {
      activeLevels.set([5, 1]);
      statuses.set({ 5: 'ready', 1: 'loading' });
      fixture.detectChanges();

      expect(message()).toContain('kanji.loadingState');
    });

    it('says the questions are loading while the index loads', () => {
      indexStatus.set('loading');
      fixture.detectChanges();

      expect(message()).toContain('kanji.loadingState');
    });

    it('reports an error when an active level failed', () => {
      activeLevels.set([5, 4]);
      statuses.set({ 5: 'ready', 4: 'error' });
      fixture.detectChanges();

      expect(message()).toContain('kanji.errorState');
    });

    it('reports an error when the index failed', () => {
      indexStatus.set('error');
      fixture.detectChanges();

      expect(message()).toContain('kanji.errorState');
    });
  });
});
