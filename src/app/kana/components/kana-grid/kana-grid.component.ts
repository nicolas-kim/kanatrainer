import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { NgScrollbar } from 'ngx-scrollbar';
import { DialogModule } from 'primeng/dialog';
import { ToggleButtonModule } from 'primeng/togglebutton';

import { KanaChartComponent } from 'app/kana/components/kana-chart/kana-chart.component';
import { FEATURE_FLAGS_TOKEN } from 'app/kana/constants/feature-flags.constant';
import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { KanaRowGroup } from 'app/kana/models/kana-row-group.model';
import { Script } from 'app/kana/enums/script.enum';
import { KanaSelectionService } from 'app/kana/services/kana-selection.service';
import { SettingsService } from 'app/kana/services/settings.service';

interface ScriptSection {
  script: Script;
  groups: KanaRowGroup[];
}

const SCRIPTS: Script[] = [Script.Hiragana, Script.Katakana, Script.Kanji];

@Component({
  selector: 'kat-kana-grid',
  imports: [
    FormsModule,
    TranslatePipe,
    ButtonModule,
    DialogModule,
    ToggleButtonModule,
    KanaChartComponent,
    NgScrollbar,
  ],
  templateUrl: './kana-grid.component.html',
  styleUrl: './kana-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaGridComponent {
  protected readonly selection = inject(KanaSelectionService);
  protected readonly settings = inject(SettingsService);
  private readonly flags = inject(FEATURE_FLAGS_TOKEN);

  /** Kanji sections stay hidden while the kanji flag is off; empty sections are dropped. */
  protected readonly sections: ScriptSection[] = SCRIPTS.filter(
    (script) => script !== Script.Kanji || this.flags.kanji,
  )
    .map((script) => ({ script, groups: KANA_ROW_GROUPS.filter((g) => g.script === script) }))
    .filter((section) => section.groups.length > 0);

  protected readonly Script = Script;
  protected readonly chartOpen = signal(false);
  /** Kept after closing so the popup does not blank out during its hide animation. */
  protected readonly chartScript = signal<Script>(Script.Hiragana);
  private chartTrigger: HTMLElement | null = null;

  protected openChart(script: Script, event: Event): void {
    this.chartTrigger = (event.target as HTMLElement | null)?.closest('button') ?? null;
    this.chartScript.set(script);
    this.chartOpen.set(true);
  }

  /** The dialog does not restore focus itself; send keyboard users back to the Chart button. */
  protected onChartHide(): void {
    this.chartTrigger?.focus();
    this.chartTrigger = null;
  }
}
