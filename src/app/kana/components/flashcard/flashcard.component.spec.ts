import { signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { QuizQuestion } from 'app/kana/models/quiz-question.model';
import { QuizService } from 'app/kana/services/quiz.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { FlashcardComponent } from './flashcard.component';

const KA: KanaChar = { glyph: 'か', romaji: ['ka'], script: Script.Hiragana, row: KanaRow.K };
const KI: KanaChar = { glyph: 'き', romaji: ['ki'], script: Script.Hiragana, row: KanaRow.K };
const N: KanaChar = { glyph: 'ん', romaji: ['n', 'nn'], script: Script.Hiragana, row: KanaRow.NN };

describe('FlashcardComponent', () => {
  let fixture: ComponentFixture<FlashcardComponent>;
  let current: ReturnType<typeof signal<QuizQuestion | null>>;
  let showHint: ReturnType<typeof signal<boolean>>;
  let quiz: {
    current: unknown;
    score: unknown;
    streak: unknown;
    isFinalAnswer: jest.Mock;
    submit: jest.Mock;
    skip: jest.Mock;
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const input = (): HTMLTextAreaElement =>
    el().querySelector('.flashcard__input') as HTMLTextAreaElement;
  const type = (value: string, init: InputEventInit = {}): void => {
    input().value = value;
    input().dispatchEvent(new InputEvent('input', init));
    fixture.detectChanges();
  };
  const pressEnter = (value: string, init: KeyboardEventInit = {}): void => {
    input().value = value;
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ...init }));
    fixture.detectChanges();
  };
  const clickSkip = (): void => {
    (el().querySelector('.flashcard__skip') as HTMLElement).click();
    fixture.detectChanges();
  };
  /** A focusable element outside the flashcard, standing in for a kana-grid toggle. */
  const focusOutside = (): HTMLButtonElement => {
    const button = document.createElement('button');
    document.body.appendChild(button);
    button.focus();
    return button;
  };

  beforeEach(() => {
    current = signal<QuizQuestion | null>({ char: KA });
    showHint = signal(false);
    quiz = {
      current,
      score: signal(3),
      streak: signal(2),
      isFinalAnswer: jest.fn((v: string) => v.normalize('NFKC') === 'ka'),
      submit: jest.fn((v: string) => {
        const correct = current()?.char.romaji.includes(v) ?? false;
        current.set({ char: KI });
        return correct;
      }),
      skip: jest.fn(() => current.set({ char: KI })),
    };
    TestBed.configureTestingModule({
      imports: [FlashcardComponent],
      providers: [
        provideTranslateService(),
        { provide: QuizService, useValue: quiz },
        { provide: SettingsService, useValue: { font: signal(KanaFont.NotoSerif), showHint } },
      ],
    });
    fixture = TestBed.createComponent(FlashcardComponent);
    fixture.detectChanges();
  });

  it('renders the glyph with the selected font class', () => {
    const glyph = el().querySelector('.flashcard__glyph') as HTMLElement;

    expect(glyph.textContent?.trim()).toBe('か');
    expect(glyph.classList).toContain('kana-font--noto-serif');
  });

  it('submits and clears the input when a correct romaji is typed', () => {
    type('ka');

    expect(quiz.submit).toHaveBeenCalledWith('ka');
    expect(input().value).toBe('');
  });

  it('does not submit while the typed value does not match', () => {
    type('k');

    expect(quiz.submit).not.toHaveBeenCalled();
    expect(input().value).toBe('k');
  });

  it('on Enter with a wrong value submits and reveals the correct romaji', () => {
    input().value = 'xx';
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();

    expect(quiz.submit).toHaveBeenCalledWith('xx');
    expect(el().querySelector('.flashcard__reveal')?.textContent?.trim()).toBe('ka');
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
    input().value = 'か';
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
      expect(el().querySelector('.flashcard__reveal')?.textContent?.trim()).toBe('ka');
    },
  );

  it('drops line breaks that get into the answer, then checks it', () => {
    type('k\na');

    expect(quiz.submit).toHaveBeenCalledWith('ka');
  });

  it('keeps the original char reveal when the question advances on submit', () => {
    input().value = 'xx';
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();

    expect(el().querySelector('.flashcard__reveal')?.textContent?.trim()).toBe('ka');
    expect(el().querySelector('.flashcard__glyph')?.textContent?.trim()).toBe('き');
  });

  it('re-focuses the input after the user skips', () => {
    input().blur();
    expect(document.activeElement).not.toBe(input());

    clickSkip();

    expect(document.activeElement).toBe(input());
  });

  it('focuses the input when it first appears', async () => {
    await fixture.whenStable();

    expect(document.activeElement).toBe(input());
  });

  it('focuses the input when a question appears after the empty state', async () => {
    current.set(null);
    fixture.detectChanges();
    const outside = focusOutside();

    current.set({ char: KA });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.activeElement).toBe(input());
    outside.remove();
  });

  it('does not move focus when the pool redraws the question', async () => {
    await fixture.whenStable();
    const outside = focusOutside();

    current.set({ char: KI });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('clears a partial answer when skipping', () => {
    type('k');

    clickSkip();

    expect(input().value).toBe('');
  });

  it('clears a partial answer when the pool redraws the question', () => {
    type('k');

    current.set({ char: KI });
    fixture.detectChanges();

    expect(input().value).toBe('');
  });

  it('waits for a second n on ん instead of auto-submitting a single n', () => {
    current.set({ char: N });
    fixture.detectChanges();
    quiz.isFinalAnswer.mockImplementation((v: string) => v === 'nn');

    type('n');

    expect(quiz.isFinalAnswer).toHaveBeenCalledWith('n');
    expect(quiz.submit).not.toHaveBeenCalled();
    expect(input().value).toBe('n');

    type('nn');

    expect(quiz.submit).toHaveBeenCalledWith('nn');
    expect(input().value).toBe('');
  });

  it('accepts Enter on a single n for ん as a correct answer without a reveal', () => {
    current.set({ char: N });
    fixture.detectChanges();
    quiz.isFinalAnswer.mockReturnValue(false);
    type('n');

    pressEnter('n');

    expect(quiz.submit).toHaveBeenCalledWith('n');
    expect(el().querySelector('.flashcard__reveal')).toBeNull();
    expect(input().value).toBe('');
  });

  it('does not reveal the answer on a correct Enter', () => {
    pressEnter('ka');

    expect(quiz.submit).toHaveBeenCalledWith('ka');
    expect(el().querySelector('.flashcard__reveal')).toBeNull();
  });

  it('auto-submits full-width romaji', () => {
    type('ｋａ');

    expect(quiz.submit).toHaveBeenCalledWith('ｋａ');
    expect(input().value).toBe('');
  });

  it('ignores input events while an IME composition is active', () => {
    type('ka', { isComposing: true });

    expect(quiz.isFinalAnswer).not.toHaveBeenCalled();
    expect(quiz.submit).not.toHaveBeenCalled();
  });

  it('checks the committed text when an IME composition ends', () => {
    input().value = 'ｋａ';
    input().dispatchEvent(new CompositionEvent('compositionend'));
    fixture.detectChanges();

    expect(quiz.submit).toHaveBeenCalledWith('ｋａ');
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('ignores an Enter that confirms an IME composition (%s)', (_, init) => {
    pressEnter('し', init);

    expect(quiz.submit).not.toHaveBeenCalled();
    expect(el().querySelector('.flashcard__reveal')).toBeNull();
    expect(input().value).toBe('し');
  });

  it('ignores Enter on an empty value', () => {
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(quiz.submit).not.toHaveBeenCalled();
  });

  it('skip calls quiz.skip and reveals the skipped char romaji', () => {
    (el().querySelector('.flashcard__skip') as HTMLElement).click();
    fixture.detectChanges();

    expect(quiz.skip).toHaveBeenCalled();
    expect(el().querySelector('.flashcard__reveal')?.textContent?.trim()).toBe('ka');
    expect(el().querySelector('.flashcard__glyph')?.textContent?.trim()).toBe('き');
  });

  it('clears the reveal after 1500 ms', fakeAsync(() => {
    (el().querySelector('.flashcard__skip') as HTMLElement).click();
    fixture.detectChanges();

    tick(1500);
    fixture.detectChanges();

    expect(el().querySelector('.flashcard__reveal')).toBeNull();
  }));

  it('discards pending reveal timers on destroy', fakeAsync(() => {
    (el().querySelector('.flashcard__skip') as HTMLElement).click();

    fixture.destroy();

    expect(() => tick(1500)).not.toThrow();
  }));

  it('shows score and streak', () => {
    expect(el().querySelector('.flashcard__score')?.textContent).toContain('3');
    expect(el().querySelector('.flashcard__streak')?.textContent).toContain('2');
  });

  it('announces the reveal politely with a text label, not color alone', () => {
    (el().querySelector('.flashcard__skip') as HTMLElement).click();
    fixture.detectChanges();

    const slot = el().querySelector('.flashcard__reveal-slot') as HTMLElement;

    expect(slot.getAttribute('aria-live')).toBe('polite');
    expect(slot.querySelector('.flashcard__reveal-glyph')?.textContent?.trim()).toBe('か');
    expect(slot.querySelector('.flashcard__reveal-label')?.textContent?.trim()).toBe(
      'flashcard.answer',
    );
  });

  it('renders the hint from a single interpolated translation', () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      flashcard: { hint: '{{script}}, {{row}}' },
      scripts: { hiragana: 'Hiragana' },
      kana: { rows: { k: 'K row' } },
    });
    translate.use('en');
    showHint.set(true);
    fixture.detectChanges();

    expect(el().querySelector('.flashcard__hint')?.textContent?.trim()).toBe('Hiragana, K row');
  });

  it('shows the hint only when enabled', () => {
    expect(el().querySelector('.flashcard__hint')).toBeNull();

    showHint.set(true);
    fixture.detectChanges();

    expect(el().querySelector('.flashcard__hint')).not.toBeNull();
  });

  it('renders the empty state and no input when there is no current question', () => {
    current.set(null);
    fixture.detectChanges();

    expect(el().querySelector('.flashcard__empty')).not.toBeNull();
    expect(input()).toBeNull();
  });
});
