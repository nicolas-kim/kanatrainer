import { effect, inject, Injectable, signal } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { KanaFont } from 'app/kana/enums/kana-font.enum';

interface Settings {
  font: KanaFont;
  showHint: boolean;
}

const STORAGE_KEY = 'kt.settings';
const DEFAULTS: Settings = { font: KanaFont.NotoSans, showHint: false };

function sanitize(raw: unknown): Settings {
  const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const font = (Object.values(KanaFont) as unknown[]).includes(obj['font'])
    ? (obj['font'] as KanaFont)
    : DEFAULTS.font;
  const showHint = typeof obj['showHint'] === 'boolean' ? obj['showHint'] : DEFAULTS.showHint;
  return { font, showHint };
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly storage = inject(LocalStorageService);
  private readonly initial = sanitize(this.storage.read<unknown>(STORAGE_KEY, null));

  readonly font = signal<KanaFont>(this.initial.font);
  readonly showHint = signal<boolean>(this.initial.showHint);

  constructor() {
    effect(() => {
      this.storage.write<Settings>(STORAGE_KEY, {
        font: this.font(),
        showHint: this.showHint(),
      });
    });
  }

  setFont(font: KanaFont): void {
    this.font.set(font);
  }

  toggleHint(): void {
    this.showHint.update((v) => !v);
  }
}
