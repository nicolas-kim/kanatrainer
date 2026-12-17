import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ToggleButtonModule } from 'primeng/togglebutton';

import { KanaFont } from 'app/kana/enums/kana-font.enum';
import { KanjiStatsService } from 'app/kana/services/kanji-stats.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { SrsStatsService } from 'app/kana/services/srs-stats.service';
import { KanaWordStatsService } from 'app/kana/services/kana-word-stats.service';

let nextId = 0;

const PROMPT_KEYS = {
  kana: 'options.confirmPromptKana',
  'kana-words': 'options.confirmPromptKanaWords',
  kanji: 'options.confirmPromptKanji',
};

@Component({
  selector: 'kat-options-panel',
  imports: [FormsModule, TranslatePipe, ButtonModule, SelectButtonModule, ToggleButtonModule],
  templateUrl: './options-panel.component.html',
  styleUrl: './options-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OptionsPanelComponent {
  protected readonly settings = inject(SettingsService);
  private readonly srsStats = inject(SrsStatsService);
  private readonly kanaWordStats = inject(KanaWordStatsService);
  private readonly kanjiStats = inject(KanjiStatsService);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly injector = inject(Injector);

  /** `kana-words` and `kanji` hide the kana-only hint toggle and reset their own stats, not kana stats. */
  readonly variant = input<'kana' | 'kana-words' | 'kanji'>('kana');

  protected readonly promptKey = computed(() => PROMPT_KEYS[this.variant()]);

  protected readonly fontLabelId = `kat-options-font-label-${nextId++}`;
  protected readonly fontOptions = Object.values(KanaFont).map((font) => ({
    value: font,
    labelKey: `fonts.${font}`,
  }));
  protected readonly confirming = signal(false);

  protected setFont(font: KanaFont | null): void {
    // SelectButton emits null when the active option is clicked again; keep the current font.
    if (font) {
      this.settings.setFont(font);
    }
  }

  protected startReset(): void {
    this.confirming.set(true);
    this.focusAfterRender('.options-panel__confirm');
  }

  protected confirmReset(): void {
    const stores = {
      kana: this.srsStats,
      'kana-words': this.kanaWordStats,
      kanji: this.kanjiStats,
    };
    stores[this.variant()].reset();
    this.closePrompt();
  }

  protected cancelReset(): void {
    this.closePrompt();
  }

  private closePrompt(): void {
    this.confirming.set(false);
    this.focusAfterRender('.options-panel__reset');
  }

  /** Swapping the reset/confirm buttons destroys the focused one; hand focus to its replacement. */
  private focusAfterRender(selector: string): void {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), {
      injector: this.injector,
    });
  }
}
