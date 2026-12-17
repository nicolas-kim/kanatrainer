import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { ToggleButtonModule } from 'primeng/togglebutton';

import { JLPT_LEVELS } from 'app/kana/models/kanji-data.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { KanjiLessonSelectionService } from 'app/kana/services/kanji-lesson-selection.service';

@Component({
  selector: 'kat-kanji-lesson-picker',
  imports: [FormsModule, TranslatePipe, ButtonModule, ToggleButtonModule],
  templateUrl: './kanji-lesson-picker.component.html',
  styleUrl: './kanji-lesson-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiLessonPickerComponent {
  protected readonly selection = inject(KanjiLessonSelectionService);
  protected readonly data = inject(KanjiDataService);

  protected readonly groups = computed(() => {
    const lessons = this.data.lessons();
    return JLPT_LEVELS.map((level) => ({
      level,
      lessons: lessons.filter((l) => l.level === level),
    })).filter((g) => g.lessons.length > 0);
  });
}
