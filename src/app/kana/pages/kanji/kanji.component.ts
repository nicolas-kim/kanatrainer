import { ChangeDetectionStrategy, Component } from '@angular/core';

import { KanjiCardComponent } from 'app/kana/components/kanji-card/kanji-card.component';
import { KanjiLessonPickerComponent } from 'app/kana/components/kanji-lesson-picker/kanji-lesson-picker.component';
import { KanjiStatsViewComponent } from 'app/kana/components/kanji-stats-view/kanji-stats-view.component';
import { OptionsPanelComponent } from 'app/kana/components/options-panel/options-panel.component';

@Component({
  selector: 'kat-kanji',
  imports: [
    KanjiCardComponent,
    KanjiLessonPickerComponent,
    OptionsPanelComponent,
    KanjiStatsViewComponent,
  ],
  templateUrl: './kanji.component.html',
  styleUrl: './kanji.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiComponent {}
