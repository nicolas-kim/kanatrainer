import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { ToggleButtonModule } from 'primeng/togglebutton';

import { WORD_LEVELS, WORD_SCRIPTS } from 'app/kana/constants/word-levels.constant';
import { WordLevelSelectionService } from 'app/kana/services/word-level-selection.service';

@Component({
  selector: 'kat-word-level-picker',
  imports: [FormsModule, TranslatePipe, ButtonModule, ToggleButtonModule],
  templateUrl: './word-level-picker.component.html',
  styleUrl: './word-level-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordLevelPickerComponent {
  protected readonly selection = inject(WordLevelSelectionService);
  protected readonly scripts = WORD_SCRIPTS;
  protected readonly levels = WORD_LEVELS;
}
