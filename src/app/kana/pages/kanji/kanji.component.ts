import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'kat-kanji',
  imports: [TranslatePipe],
  templateUrl: './kanji.component.html',
  styleUrl: './kanji.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiComponent {}
