import { ChangeDetectionStrategy, Component } from '@angular/core';

import { FlashcardComponent } from 'app/kana/components/flashcard/flashcard.component';
import { KanaGridComponent } from 'app/kana/components/kana-grid/kana-grid.component';
import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';
import { StatsViewComponent } from 'app/kana/components/stats-view/stats-view.component';

@Component({
  selector: 'kat-kana',
  imports: [FlashcardComponent, KanaGridComponent, OptionsPanelComponent, StatsViewComponent],
  templateUrl: './kana.component.html',
  styleUrl: './kana.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaComponent {}
