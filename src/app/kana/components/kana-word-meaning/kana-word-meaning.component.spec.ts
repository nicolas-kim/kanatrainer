import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { SpeechService } from 'app/@core/services/speech.service';
import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaWordMeaningComponent } from './kana-word-meaning.component';

const word = (extra: Partial<KanaWord> = {}): KanaWord =>
  ({
    kana: 'ねこ',
    romaji: ['neko'],
    meaning: 'cat',
    level: 1,
    script: 'hiragana',
    key: 'hiragana:ねこ',
    tokens: [],
    ...extra,
  }) as unknown as KanaWord;

describe('KanaWordMeaningComponent', () => {
  const speech = { available: signal(false), speak: jest.fn() };
  let fixture: ComponentFixture<KanaWordMeaningComponent>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const q = (selector: string): HTMLElement | null => el().querySelector(selector);

  function render(w: KanaWord, correct: boolean): void {
    fixture.componentRef.setInput('result', { word: w, correct });
    fixture.detectChanges();
  }

  beforeEach(() => {
    speech.available.set(false);
    speech.speak.mockReset();
    TestBed.configureTestingModule({
      imports: [KanaWordMeaningComponent],
      providers: [
        provideTranslateService(),
        { provide: SettingsService, useValue: { font: signal(KanaFont.NotoSerif) } },
        { provide: SpeechService, useValue: speech },
      ],
    });
    fixture = TestBed.createComponent(KanaWordMeaningComponent);
  });

  it('shows the word, its reading, its meaning and its kanji', () => {
    render(word({ kanji: '猫' }), true);

    expect(q('.kana-word-meaning__kana')?.textContent).toBe('ねこ');
    expect(q('.kana-word-meaning__kana')?.classList).toContain('kana-font--noto-serif');
    expect(q('.kana-word-meaning__reading')?.textContent).toBe('neko');
    expect(q('.kana-word-meaning__meaning')?.textContent).toContain('kanaWords.meaningLabel');
    expect(q('.kana-word-meaning__meaning')?.textContent).toContain('cat');
    expect(q('.kana-word-meaning__kanji')?.textContent).toContain('kanaWords.kanjiLabel');
    expect(q('.kana-word-meaning__kanji .kanji-fallback')?.textContent).toBe('猫');
  });

  it('leaves out the kanji row for a word written only in kana', () => {
    render(word(), true);

    expect(q('.kana-word-meaning__kanji')).toBeNull();
  });

  it('states the outcome as text, not colour alone', () => {
    render(word(), true);

    expect(q('.kana-word-meaning')?.classList).toContain('kana-word-meaning--correct');
    expect(q('.kana-word-meaning__status-text')?.textContent?.trim()).toBe('kanaWords.correct');
    expect(q('.kana-word-meaning__status .pi-check')).not.toBeNull();

    render(word(), false);

    expect(q('.kana-word-meaning')?.classList).toContain('kana-word-meaning--missed');
    expect(q('.kana-word-meaning__status-text')?.textContent?.trim()).toBe('kanaWords.missed');
    expect(q('.kana-word-meaning__status .pi-times')).not.toBeNull();
  });

  it('emits closed from the close button', () => {
    render(word(), true);
    const closed = jest.fn();
    fixture.componentInstance.closed.subscribe(closed);

    (q('.kana-word-meaning__close') as HTMLElement).click();

    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('offers to listen to the word', () => {
    speech.available.set(true);
    render(word(), true);

    q('kat-listen-button button')?.click();

    expect(speech.speak).toHaveBeenCalledWith('ねこ');
  });
});
