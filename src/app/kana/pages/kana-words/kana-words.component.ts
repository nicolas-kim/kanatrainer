import { ChangeDetectionStrategy, Component } from '@angular/core';

import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';
import { KanaWordCardComponent } from 'app/kana/components/kana-word-card/kana-word-card.component';
import { KanaWordLevelPickerComponent } from 'app/kana/components/kana-word-level-picker/kana-word-level-picker.component';
import { KanaWordStatsViewComponent } from 'app/kana/components/kana-word-stats-view/kana-word-stats-view.component';

@Component({
  selector: 'kat-kana-words',
  imports: [
    KanaWordCardComponent,
    KanaWordLevelPickerComponent,
    OptionsPanelComponent,
    KanaWordStatsViewComponent,
  ],
  templateUrl: './kana-words.component.html',
  styleUrl: './kana-words.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaWordsComponent {}
