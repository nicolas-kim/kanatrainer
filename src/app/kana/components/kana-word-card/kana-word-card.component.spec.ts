import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaWordQuizService } from 'app/kana/services/kana-word-quiz.service';
import { KanaWordCardComponent } from './kana-word-card.component';

const word = (kana: string, romaji: string[], extra: Partial<KanaWord> = {}): KanaWord =>
  ({
    kana,
    romaji,
    meaning: 'cat',
    level: 1,
    script: 'hiragana',
    key: `hiragana:${kana}`,
    tokens: [],
    ...extra,
  }) as unknown as KanaWord;

const NEKO = word('ねこ', ['neko'], { kanji: '猫' });
const PARKING = word('ちゅうしゃじょう', ['chuushajou'], { meaning: 'parking lot' });

describe('KanaWordCardComponent', () => {
  let fixture: ComponentFixture<KanaWordCardComponent>;
  let current: ReturnType<typeof signal<KanaWord | null>>;
  let last: ReturnType<typeof signal<{ word: KanaWord; correct: boolean } | null>>;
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
    el().querySelector('.kana-word-card__input') as HTMLTextAreaElement;

  beforeEach(() => {
    current = signal<KanaWord | null>(NEKO);
    last = signal<{ word: KanaWord; correct: boolean } | null>(null);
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
      imports: [KanaWordCardComponent],
      providers: [
        provideTranslateService(),
        { provide: KanaWordQuizService, useValue: quiz },
        { provide: SettingsService, useValue: { font: signal(KanaFont.NotoSerif) } },
      ],
    });
    fixture = TestBed.createComponent(KanaWordCardComponent);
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

  it('shows the meaning card for the last answer', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();

    const meaning = el().querySelector('kat-kana-word-meaning') as HTMLElement;
    expect(meaning.textContent).toContain('ねこ');
    expect(meaning.textContent).toContain('cat');
    expect(meaning.querySelector('.kana-word-meaning--correct')).not.toBeNull();
  });

  it('shows the word as one square per kana', () => {
    const cells = el().querySelector('.kana-word-card__cells') as HTMLElement;
    const squares = [...el().querySelectorAll('.kana-word-card__cell')].map((c) => c.textContent);

    expect(squares).toEqual(['ね', 'こ']);
    expect(cells.style.getPropertyValue('--count')).toBe('2');
  });

  it('keeps a long word on one row, small kana in their own square', () => {
    current.set(PARKING);
    fixture.detectChanges();

    const cells = el().querySelector('.kana-word-card__cells') as HTMLElement;
    const squares = [...el().querySelectorAll('.kana-word-card__cell')].map((c) => c.textContent);

    expect(squares).toEqual(['ち', 'ゅ', 'う', 'し', 'ゃ', 'じ', 'ょ', 'う']);
    expect(cells.style.getPropertyValue('--count')).toBe('8');
  });

  it('hides the meaning card when closed and refocuses the input', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();
    input().blur();

    (el().querySelector('.kana-word-meaning__close') as HTMLElement).click();
    fixture.detectChanges();

    expect(el().querySelector('kat-kana-word-meaning')).toBeNull();
    expect(document.activeElement).toBe(input());
    expect(el().querySelector('.kana-word-card__meaning-slot[aria-live]')).not.toBeNull();
  });

  it('shows the meaning card again on the next answer', () => {
    last.set({ word: NEKO, correct: true });
    fixture.detectChanges();
    (el().querySelector('.kana-word-meaning__close') as HTMLElement).click();
    fixture.detectChanges();

    last.set({ word: PARKING, correct: false });
    fixture.detectChanges();

    expect(el().querySelector('kat-kana-word-meaning')?.textContent).toContain('parking lot');
  });

  it('shows the empty state when there is no word', () => {
    current.set(null);
    fixture.detectChanges();

    expect(el().querySelector('.kana-word-card__empty')).not.toBeNull();
    expect(input()).toBeNull();
  });
});
