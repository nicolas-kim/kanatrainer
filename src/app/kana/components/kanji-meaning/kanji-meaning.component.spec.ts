import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { KanjiEntryData } from 'app/kana/models/kanji-data.model';
import { KanjiQuestion } from 'app/kana/models/kanji-question.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { SpeechService } from 'app/@core/services/speech.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { signal } from '@angular/core';
import en from '../../../../assets/i18n/en-US.json';
import { KanjiMeaningComponent } from './kanji-meaning.component';

const SENTENCE = {
  id: '今:1',
  kanji: '今',
  kind: 'sentence',
  text: '今日は雨です。',
  target: [0, 2],
  readings: ['きょう', 'こんにち'],
  word: '今日',
  wordReading: 'きょう',
  gloss: ['today', 'this day'],
  translation: 'It is raining today.',
  source: { ja: { id: 11, author: 'alice' }, en: { id: 22, author: null } },
  level: 5,
  lesson: 1,
  romaji: ['kyou', 'konnichi'],
} as unknown as KanjiQuestion;

const ALONE = {
  ...SENTENCE,
  id: '今:alone',
  kind: 'alone',
  text: '今',
  target: [0, 1],
  readings: ['いま'],
  translation: undefined,
  source: undefined,
} as unknown as KanjiQuestion;

const ENTRIES: Record<string, KanjiEntryData> = {
  今: {
    glyph: '今',
    level: 5,
    meanings: ['now'],
    onyomi: ['コン', 'キン'],
    kunyomi: ['いま'],
    strokes: 4,
  },
  日: {
    glyph: '日',
    level: 5,
    meanings: ['day', 'sun'],
    onyomi: ['ニチ'],
    kunyomi: ['ひ', 'か'],
    strokes: 4,
  },
};

describe('KanjiMeaningComponent', () => {
  const speech = { available: signal(false), speak: jest.fn() };
  let fixture: ComponentFixture<KanjiMeaningComponent>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const show = (question: KanjiQuestion, correct = true): void => {
    fixture.componentRef.setInput('result', { question, correct });
    fixture.detectChanges();
  };

  beforeEach(() => {
    speech.available.set(false);
    speech.speak.mockReset();
    TestBed.configureTestingModule({
      imports: [KanjiMeaningComponent],
      providers: [
        provideTranslateService(),
        { provide: KanjiDataService, useValue: { entry: (g: string) => ENTRIES[g] } },
        { provide: SettingsService, useValue: { font: signal(KanaFont.NotoSerif) } },
        { provide: SpeechService, useValue: speech },
      ],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    translate.use('en');
    fixture = TestBed.createComponent(KanjiMeaningComponent);
  });

  it('puts the main reading over the target', () => {
    show(SENTENCE);

    expect(el().querySelector('.kanji-meaning__sentence rt')?.textContent).toBe('きょう');
    expect(el().querySelector('.kanji-meaning__sentence ruby')?.firstChild?.textContent).toBe(
      '今日',
    );
  });

  describe('with furigana over the whole sentence', () => {
    const FURIGANA = {
      ...SENTENCE,
      furigana: [
        [0, 2, 'きょう'],
        [3, 4, 'あめ'],
      ],
      source: { ...SENTENCE.source!, furiganaBy: 'bob' },
    } as unknown as KanjiQuestion;

    const sentence = (): HTMLElement =>
      el().querySelector('.kanji-meaning__sentence') as HTMLElement;
    /** The sentence as read without its furigana. */
    const bareText = (): string => {
      const copy = sentence().cloneNode(true) as HTMLElement;
      copy.querySelectorAll('rt').forEach((rt) => rt.remove());
      return copy.textContent?.trim() ?? '';
    };

    it('puts a reading over every kanji', () => {
      show(FURIGANA);

      const rubies = Array.from(sentence().querySelectorAll('ruby'));
      expect(rubies.map((r) => r.querySelector('rt')?.textContent)).toEqual(['きょう', 'あめ']);
      expect(rubies.map((r) => r.firstChild?.textContent)).toEqual(['今日', '雨']);
      expect(sentence().querySelector('rt')?.classList).toContain('kana-font--noto-serif');
    });

    it('reads the sentence aloud with its furigana', () => {
      speech.available.set(true);
      show(FURIGANA);

      el().querySelector<HTMLButtonElement>('kat-listen-button button')?.click();

      expect(speech.speak).toHaveBeenCalledWith('きょうはあめです。');
    });

    it('keeps the sentence text intact around the readings', () => {
      show(FURIGANA);

      expect(bareText()).toBe('今日は雨です。');
    });

    it('underlines the target, as on the question', () => {
      show(FURIGANA);

      const target = sentence().querySelector('u.kanji-meaning__target') as HTMLElement;
      expect(target.querySelector('ruby')?.firstChild?.textContent).toBe('今日');
      expect(target.textContent).not.toContain('雨');
    });

    it('lets the line break between parts, never before closing punctuation', () => {
      show({
        ...FURIGANA,
        text: '一、二、三。',
        target: [2, 3],
        furigana: [
          [0, 1, 'いち'],
          [2, 3, 'に'],
          [4, 5, 'さん'],
        ],
      } as unknown as KanjiQuestion);

      // one opportunity before each kanji after the first, none before 、 or 。
      const before = Array.from(sentence().querySelectorAll('wbr')).map((w) =>
        (w.nextElementSibling as HTMLElement).textContent?.charAt(0),
      );
      expect(before).toEqual(['二', '三']);
    });

    it('credits the person who wrote the furigana', () => {
      show(FURIGANA);

      expect(el().querySelector('.kanji-meaning__furigana-credit')?.textContent?.trim()).toBe(
        'Furigana by bob.',
      );
    });

    it('credits no one for automatic furigana', () => {
      show({ ...FURIGANA, source: SENTENCE.source } as KanjiQuestion);

      expect(el().querySelector('.kanji-meaning__furigana-credit')).toBeNull();
    });
  });

  it('states the outcome', () => {
    show(SENTENCE, false);

    expect(el().querySelector('.kanji-meaning')?.classList).toContain('kanji-meaning--missed');
    expect(el().querySelector('.kanji-meaning__status')?.textContent).toContain('Missed');
  });

  it('lists the other readings', () => {
    show(SENTENCE);

    expect(el().querySelector('.kanji-meaning__also')?.textContent).toContain('こんにち');
  });

  it('does not list other readings when there is only one', () => {
    show(ALONE);

    expect(el().querySelector('.kanji-meaning__also')).toBeNull();
  });

  it('shows the word, its reading and gloss', () => {
    show(SENTENCE);

    const word = el().querySelector('.kanji-meaning__word') as HTMLElement;
    expect(word.textContent).toContain('今日');
    expect(word.textContent).toContain('きょう');
    expect(word.textContent).toContain('today, this day');
  });

  it('shows each kanji of the word with on and kun readings', () => {
    show(SENTENCE);

    const blocks = el().querySelectorAll('.kanji-meaning__kanji');
    expect(blocks.length).toBe(2);
    expect(blocks[1].textContent).toContain('日');
    expect(blocks[1].textContent).toContain('day, sun');
    expect(blocks[1].textContent).toContain('ニチ');
    expect(blocks[1].textContent).toContain('ひ、か');
    expect(blocks[1].textContent).toContain('4 strokes');
  });

  it('offers to listen to the sentence, read with its furigana, and to the word', () => {
    speech.available.set(true);
    show(SENTENCE);

    const buttons = el().querySelectorAll<HTMLButtonElement>('kat-listen-button button');
    expect(buttons.length).toBe(2);
    buttons[0].click();
    buttons[1].click();

    // Without furigana data only the target has a reading; the rest is read as written.
    expect(speech.speak).toHaveBeenNthCalledWith(1, 'きょうは雨です。');
    expect(speech.speak).toHaveBeenNthCalledWith(2, 'きょう');
  });

  it('folds the kanji details behind a toggle, unfolded on click', () => {
    show(SENTENCE);

    const toggle = el().querySelector('.kanji-meaning__toggle') as HTMLButtonElement;
    const list = el().querySelector('.kanji-meaning__kanji-list') as HTMLElement;
    expect(toggle.textContent).toContain('Show kanji details (2)');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(list.id);
    expect(list.classList).not.toContain('kanji-meaning__kanji-list--open');

    toggle.click();
    fixture.detectChanges();

    expect(toggle.textContent).toContain('Hide kanji details');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(list.classList).toContain('kanji-meaning__kanji-list--open');
  });

  it('folds the kanji details again for the next answer', () => {
    show(SENTENCE);
    (el().querySelector('.kanji-meaning__toggle') as HTMLButtonElement).click();
    fixture.detectChanges();

    show(SENTENCE, false);

    expect(el().querySelector('.kanji-meaning__toggle')?.getAttribute('aria-expanded')).toBe(
      'false',
    );
  });

  it('marks the okurigana boundary of kun readings with a middle dot', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [KanjiMeaningComponent],
      providers: [
        provideTranslateService(),
        {
          provide: KanjiDataService,
          useValue: { entry: () => ({ ...ENTRIES['今'], kunyomi: ['た.べる'] }) },
        },
        { provide: SettingsService, useValue: { font: signal(KanaFont.NotoSerif) } },
      ],
    });
    fixture = TestBed.createComponent(KanjiMeaningComponent);
    show(ALONE);

    expect(el().querySelector('.kanji-meaning__kanji')?.textContent).toContain('た・べる');
  });

  it('links both sentences on Tatoeba', () => {
    show(SENTENCE);

    const hrefs = Array.from(el().querySelectorAll('.kanji-meaning__credit a')).map((a) =>
      a.getAttribute('href'),
    );
    expect(hrefs).toEqual([
      'https://tatoeba.org/en/sentences/show/11',
      'https://tatoeba.org/en/sentences/show/22',
    ]);
  });

  it('credits Tatoeba contributors when the author is unknown', () => {
    show(SENTENCE);

    expect(el().querySelector('.kanji-meaning__credit')?.textContent).toContain('alice');
    expect(el().querySelector('.kanji-meaning__credit')?.textContent).toContain(
      'Tatoeba contributors',
    );
  });

  it('reads the credit line with a single hash per id', () => {
    show(SENTENCE);

    expect(
      el().querySelector('.kanji-meaning__credit')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('Sentence #11 by alice, translation #22 by Tatoeba contributors, Tatoeba, CC BY 2.0 FR');
  });

  it('hides translation and credit for an alone question', () => {
    show(ALONE);

    expect(el().querySelector('.kanji-meaning__translation')).toBeNull();
    expect(el().querySelector('.kanji-meaning__credit')).toBeNull();
  });

  it('emits closed from the close button', () => {
    show(SENTENCE);
    const closed = jest.fn();
    fixture.componentInstance.closed.subscribe(closed);

    (el().querySelector('.kanji-meaning__close') as HTMLElement).click();

    expect(closed).toHaveBeenCalled();
  });
});
