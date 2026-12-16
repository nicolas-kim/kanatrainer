import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { NgScrollbar } from 'ngx-scrollbar';

import { buildKanaChart } from 'app/kana/constants/kana-chart.constant';
import { Script } from 'app/kana/enums/script.enum';
import { SettingsService } from 'app/kana/services/settings.service';

/** Reference chart of one script: every kana with its main romaji, in textbook layout. */
@Component({
  selector: 'kat-kana-chart',
  imports: [NgScrollbar, TranslatePipe],
  templateUrl: './kana-chart.component.html',
  styleUrl: './kana-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaChartComponent {
  protected readonly settings = inject(SettingsService);

  readonly script = input.required<Script>();

  protected readonly tables = computed(() => buildKanaChart(this.script()));
}
