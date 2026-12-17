import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';

import { pickJapaneseVoice, SpeechService } from './speech.service';

const voice = (lang: string, extra: Partial<SpeechSynthesisVoice> = {}): SpeechSynthesisVoice =>
  ({
    lang,
    name: lang,
    default: false,
    localService: false,
    voiceURI: lang,
    ...extra,
  }) as SpeechSynthesisVoice;

class FakeSynth extends EventTarget {
  voices: SpeechSynthesisVoice[] = [];
  spoken: SpeechSynthesisUtterance[] = [];
  cancel = jest.fn();
  getVoices = (): SpeechSynthesisVoice[] => this.voices;
  speak = (u: SpeechSynthesisUtterance): void => {
    this.spoken.push(u);
  };
}

describe('pickJapaneseVoice', () => {
  it('prefers the default Japanese voice, then one on the device', () => {
    const local = voice('ja-JP', { localService: true });
    const preferred = voice('ja-JP', { default: true });

    expect(pickJapaneseVoice([voice('en-US'), local, preferred])).toBe(preferred);
    expect(pickJapaneseVoice([voice('ja_JP'), local])).toBe(local);
    expect(pickJapaneseVoice([voice('en-US', { default: true })])).toBeNull();
  });
});

describe('SpeechService', () => {
  let synth: FakeSynth;

  // jsdom has no speech synthesis: give the document's window a fake one.
  function create(): SpeechService {
    const view = { speechSynthesis: synth } as unknown as Window;
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { defaultView: view } }],
    });
    return TestBed.inject(SpeechService);
  }

  beforeEach(() => {
    synth = new FakeSynth();
    (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = class {
      voice: SpeechSynthesisVoice | null = null;
      lang = '';
      rate = 1;
      constructor(readonly text: string) {}
    };
  });

  afterEach(() => {
    delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance;
  });

  it('is unavailable without a Japanese voice', () => {
    synth.voices = [voice('en-US')];
    const speech = create();

    speech.speak('ねこ');

    expect(speech.available()).toBe(false);
    expect(synth.spoken).toEqual([]);
  });

  it('picks up voices that arrive after the page loads', () => {
    const speech = create();
    expect(speech.available()).toBe(false);

    synth.voices = [voice('ja-JP')];
    synth.dispatchEvent(new Event('voiceschanged'));

    expect(speech.available()).toBe(true);
  });

  it('reads with the Japanese voice, cutting off what is still being read', () => {
    const ja = voice('ja-JP');
    synth.voices = [ja];
    const speech = create();

    speech.speak('ねこ');

    expect(synth.cancel).toHaveBeenCalled();
    expect(synth.spoken).toHaveLength(1);
    expect(synth.spoken[0]).toMatchObject({ text: 'ねこ', voice: ja, lang: 'ja-JP' });
  });
});
