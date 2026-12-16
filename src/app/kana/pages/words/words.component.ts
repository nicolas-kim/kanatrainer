import { ChangeDetectionStrategy, Component } from '@angular/core';

import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';
import { WordCardComponent } from 'app/kana/components/word-card/word-card.component';
import { WordLevelPickerComponent } from 'app/kana/components/word-level-picker/word-level-picker.component';
import { WordStatsViewComponent } from 'app/kana/components/word-stats-view/word-stats-view.component';

@Component({
  selector: 'kat-words',
  imports: [
    WordCardComponent,
    WordLevelPickerComponent,
    OptionsPanelComponent,
    WordStatsViewComponent,
  ],
  templateUrl: './words.component.html',
  styleUrl: './words.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordsComponent {}
