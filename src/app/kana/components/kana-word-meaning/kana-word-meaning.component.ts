import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';

import { ListenButtonComponent } from 'app/kana/components/listen-button/listen-button.component';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { SettingsService } from 'app/kana/services/settings.service';

export interface KanaWordResult {
  word: KanaWord;
  correct: boolean;
}

@Component({
  selector: 'kat-kana-word-meaning',
  imports: [TranslatePipe, ButtonModule, ListenButtonComponent],
  templateUrl: './kana-word-meaning.component.html',
  styleUrl: './kana-word-meaning.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaWordMeaningComponent {
  protected readonly settings = inject(SettingsService);

  readonly result = input.required<KanaWordResult>();
  readonly closed = output<void>();
}
