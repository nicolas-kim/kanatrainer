import { ChangeDetectionStrategy, Component } from '@angular/core';

import { FlashcardComponent } from 'app/kana/components/flashcard/flashcard.component';
import { KanaGridComponent } from 'app/kana/components/kana-grid/kana-grid.component';
import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';
import { StatsViewComponent } from 'app/kana/components/stats-view/stats-view.component';

@Component({
  selector: 'kat-trainer',
  imports: [FlashcardComponent, KanaGridComponent, OptionsPanelComponent, StatsViewComponent],
  templateUrl: './trainer.component.html',
  styleUrl: './trainer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrainerComponent {}
