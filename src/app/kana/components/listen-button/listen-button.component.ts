import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';

import { SpeechService } from 'app/@core/services/speech.service';

/** A speaker button that reads `text` aloud; absent when the browser has no Japanese voice. */
@Component({
  selector: 'kat-listen-button',
  imports: [TranslatePipe, ButtonModule],
  templateUrl: './listen-button.component.html',
  styleUrl: './listen-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListenButtonComponent {
  protected readonly speech = inject(SpeechService);

  /** What to read, best in kana so the reading is the one taught. */
  readonly text = input.required<string>();
  /** Translation key of the button's accessible name. */
  readonly label = input.required<string>();
}
