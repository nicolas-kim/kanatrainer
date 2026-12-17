import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { ToggleButtonModule } from 'primeng/togglebutton';

import { KANA_WORD_LEVELS, KANA_WORD_SCRIPTS } from 'app/kana/constants/kana-word-levels.constant';
import { KanaWordLevelSelectionService } from 'app/kana/services/kana-word-level-selection.service';

@Component({
  selector: 'kat-kana-word-level-picker',
  imports: [FormsModule, TranslatePipe, ButtonModule, ToggleButtonModule],
  templateUrl: './kana-word-level-picker.component.html',
  styleUrl: './kana-word-level-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaWordLevelPickerComponent {
  protected readonly selection = inject(KanaWordLevelSelectionService);
  protected readonly scripts = KANA_WORD_SCRIPTS;
  protected readonly levels = KANA_WORD_LEVELS;
}
