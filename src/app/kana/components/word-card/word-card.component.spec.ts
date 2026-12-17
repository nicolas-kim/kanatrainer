import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { Word } from 'app/kana/models/word.model';
import { SettingsService } from 'app/kana/services/settings.service';
import { WordQuizService } from 'app/kana/services/word-quiz.service';
import { WordCardComponent } from './word-card.component';

const word = (kana: string, romaji: string[], extra: Partial<Word> = {}): Word =>
  ({
    kana,
    romaji,
    meaning: 'cat',
    level: 1,
    script: 'hiragana',
    key: `hiragana:${kana}`,
    tokens: [],
    ...extra,
  }) as unknown as Word;

const NEKO = word('ねこ', ['neko'], { kanji: '猫' });
const PARKING = word('ちゅうしゃじょう', ['chuushajou'], { meaning: 'parking lot' });

describe('WordCardComponent', () => {
  let fixture: ComponentFixture<WordCardComponent>;
  let current: ReturnType<typeof signal<Word | null>>;
  let last: ReturnType<typeof signal<{ word: Word; correct: boolean } | null>>;
  let quiz: {
    current: unknown;
    score: unknown;
    streak: unknown;
    last: unknown;
    isFinalAnswer: jest.Mock;
    submit: jest.Mock;
    skip: jest.Mock;
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const input = (): HTMLTextAreaElement =>
    el().querySelector('.word-card__input') as HTMLTextAreaElement;

  beforeEach(() => {
    current = signal<Word | null>(NEKO);
    last = signal<{ word: Word; correct: boolean } | null>(null);
    quiz = {
      current,
      score: signal(3),
      streak: signal(2),
      last,
      isFinalAnswer: jest.fn((v: string) => v === 'neko'),
      submit: jest.fn(() => true),
      skip: jest.fn(),
    };
    TestBed.configureTestingModule({
      imports: [WordCardComponent],
      providers: [
        provideTranslateService(),
        { provide: WordQuizService, useValue: quiz },
        { provide: SettingsService, useValue: { font: signal(KanaFont.NotoSerif) } },
      ],
    });
    fixture = TestBed.createComponent(WordCardComponent);
    fixture.detectChanges();
  });

  it('auto-submits a complete answer', () => {
    input().value = 'neko';
    input().dispatchEvent(new InputEvent('input'));
    fixture.detectChanges();

    expect(quiz.submit).toHaveBeenCalledWith('neko');
    expect(input().value).toBe('');
  });

  it('ignores input while composing', () => {
    input().value = 'neko';
    input().dispatchEvent(new InputEvent('input', { isComposing: true }));
    fixture.detectChanges();

    expect(quiz.submit).not.toHaveBeenCalled();
  });

  it('Enter submits a wrong answer', () => {
    input().value = 'xx';
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();

    expect(quiz.submit).toHaveBeenCalledWith('xx');
    expect(input().value).toBe('');
  });

  // Chrome for Android shows its password/payment/address bar above the keyboard on text
  // inputs, whatever their autocomplete value, but never on a textarea.
  it('answers in a one-row textarea', () => {
    expect(input().tagName).toBe('TEXTAREA');
    expect(input().getAttribute('rows')).toBe('1');
    expect(input().getAttribute('wrap')).toBe('off');
    expect(input().getAttribute('enterkeyhint')).toBe('go');
  });

  it('Enter never adds a line to the answer', () => {
    input().value = 'xx';
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    input().dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(true);
  });

  it('leaves an Enter that confirms an IME composition to the IME', () => {
    input().value = 'ねこ';
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      isComposing: true,
      cancelable: true,
    });
    input().dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(false);
    expect(quiz.submit).not.toHaveBeenCalled();
  });

  it.each(['insertLineBreak', 'insertParagraph'])(
    'submits instead of inserting a line on %s',
    (inputType) => {
      input().value = 'xx';
      const lineBreak = new InputEvent('beforeinput', { inputType, cancelable: true });
      input().dispatchEvent(lineBreak);
      fixture.detectChanges();

      expect(lineBreak.defaultPrevented).toBe(true);
      expect(quiz.submit).toHaveBeenCalledWith('xx');
      expect(input().value).toBe('');
    },
  );

  it('drops line breaks that get into the answer, then checks it', () => {
    input().value = 'ne\r\nko';
    input().dispatchEvent(new InputEvent('input'));
    fixture.detectChanges();

    expect(quiz.submit).toHaveBeenCalledWith('neko');
  });

  it('shows the last word with meaning and kanji', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();

    const meaning = el().querySelector('.word-card__meaning') as HTMLElement;
    expect(meaning.textContent).toContain('ねこ');
    expect(meaning.textContent).toContain('neko');
    expect(meaning.textContent).toContain('cat');
    expect(meaning.textContent).toContain('猫');
    expect(meaning.classList).toContain('word-card__meaning--correct');
    expect(meaning.querySelector('.word-card__meaning-kanji')?.classList).toContain(
      'kanji-fallback',
    );
  });

  it('states the outcome as text, not colour alone', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();
    const status = (): string =>
      el().querySelector('.word-card__meaning-status')?.textContent?.trim() ?? '';

    expect(status()).toBe('words.correct');

    last.set({ word: NEKO, correct: false });
    fixture.detectChanges();

    expect(status()).toBe('words.missed');
  });

  it('keeps the outcome text in its own element for screen readers', () => {
    last.set({ word: NEKO, correct: false });
    fixture.detectChanges();

    expect(el().querySelector('.word-card__meaning-status-text')?.textContent?.trim()).toBe(
      'words.missed',
    );
  });

  it('marks a missed word', () => {
    last.set({ word: NEKO, correct: false });
    fixture.detectChanges();

    expect(el().querySelector('.word-card__meaning')?.classList).toContain(
      'word-card__meaning--missed',
    );
  });

  it('sets --word-length from the word', () => {
    current.set(PARKING);
    fixture.detectChanges();

    const span = el().querySelector('.word-card__word') as HTMLElement;
    expect(span.style.getPropertyValue('--word-length')).toBe('8');
  });

  it('hides the meaning card when closed and refocuses the input', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();
    input().blur();

    (el().querySelector('.word-card__meaning-close') as HTMLElement).click();
    fixture.detectChanges();

    expect(el().querySelector('.word-card__meaning')).toBeNull();
    expect(document.activeElement).toBe(input());
    expect(el().querySelector('.word-card__meaning-slot[aria-live]')).not.toBeNull();
  });

  it('shows the meaning card again on the next answer', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();
    (el().querySelector('.word-card__meaning-close') as HTMLElement).click();
    fixture.detectChanges();

    last.set({ word: PARKING, correct: false });
    fixture.detectChanges();

    expect(el().querySelector('.word-card__meaning')?.textContent).toContain('parking lot');
  });

  it('shows the empty state when there is no word', () => {
    current.set(null);
    fixture.detectChanges();

    expect(el().querySelector('.word-card__empty')).not.toBeNull();
    expect(input()).toBeNull();
  });
});
