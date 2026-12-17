import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

/** The Japanese voice to read with: the browser's default one first, then one on the device. */
export function pickJapaneseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const japanese = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'));
  return (
    japanese.find((v) => v.default) ?? japanese.find((v) => v.localService) ?? japanese[0] ?? null
  );
}

/**
 * Reads Japanese aloud with the browser's speech synthesis. No server and no data: the voice is
 * the device's, so `available` stays false where the browser has no Japanese voice.
 */
@Injectable({ providedIn: 'root' })
export class SpeechService {
  private readonly synth = inject(DOCUMENT).defaultView?.speechSynthesis ?? null;
  private readonly voice = signal<SpeechSynthesisVoice | null>(null);

  readonly available = computed(() => this.voice() !== null);

  constructor() {
    const synth = this.synth;
    if (!synth) {
      return;
    }
    // Voices often arrive after the page loads (Chrome), hence the voiceschanged listener.
    const pick = (): void => this.voice.set(pickJapaneseVoice(synth.getVoices()));
    pick();
    synth.addEventListener('voiceschanged', pick);
    inject(DestroyRef).onDestroy(() => synth.removeEventListener('voiceschanged', pick));
  }

  /** Reads the text, cutting off whatever is still being read. */
  speak(text: string): void {
    const voice = this.voice();
    if (!this.synth || !voice || !text) {
      return;
    }
    this.synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.9;
    this.synth.speak(utterance);
  }
}
