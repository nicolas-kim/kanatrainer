import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { NgScrollbar } from 'ngx-scrollbar';
import { ButtonModule } from 'primeng/button';

import { ListenButtonComponent } from 'app/kana/components/listen-button/listen-button.component';
import { KanjiEntryData } from 'app/kana/models/kanji-data.model';
import { KanjiQuestion } from 'app/kana/models/kanji-question.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { SentenceRun, sentenceRuns } from 'app/kana/utils/sentence-runs.util';

// The kanji.credit string must keep all four placeholders (jaId, jaAuthor, enId, enAuthor).
// Private-use markers stand in for the linked ids and authors while the credit line is translated.
const MARKERS = { jaId: '\uE000', enId: '\uE001', jaAuthor: '\uE002', enAuthor: '\uE003' };

export interface KanjiResult {
  question: KanjiQuestion;
  correct: boolean;
}

const TATOEBA = 'https://tatoeba.org/en/sentences/show/';

let nextId = 0;

@Component({
  selector: 'kat-kanji-meaning',
  imports: [NgTemplateOutlet, TranslatePipe, ButtonModule, NgScrollbar, ListenButtonComponent],
  templateUrl: './kanji-meaning.component.html',
  styleUrl: './kanji-meaning.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiMeaningComponent {
  private readonly data = inject(KanjiDataService);
  protected readonly settings = inject(SettingsService);

  readonly result = input.required<KanjiResult>();
  readonly closed = output<void>();

  protected readonly tatoeba = TATOEBA;
  protected readonly JA_ID = MARKERS.jaId;
  protected readonly EN_ID = MARKERS.enId;
  protected readonly JA_AUTHOR = MARKERS.jaAuthor;
  protected readonly EN_AUTHOR = MARKERS.enAuthor;
  protected readonly creditParams = MARKERS;

  /** Whether the kanji details are unfolded (phones only); each new answer starts folded. */
  protected readonly detailsOpen = linkedSignal({ source: this.result, computation: () => false });
  protected readonly detailsId = `kanji-meaning-details-${nextId++}`;

  private readonly targetText = computed(() => {
    const { text, target } = this.result().question;
    return text.slice(target[0], target[1]);
  });

  /**
   * The sentence in runs that are or are not the target, each made of plain text and kanji with
   * their furigana. Without furigana data, only the target gets its reading.
   */
  protected readonly sentence = computed<SentenceRun[]>(() => {
    const { text, target, readings, furigana } = this.result().question;
    return sentenceRuns(text, target, furigana ?? [[target[0], target[1], readings[0]]]);
  });

  /** The sentence in kana (each kanji replaced by its furigana), so speech uses the taught reading. */
  protected readonly spokenSentence = computed(() =>
    this.sentence()
      .flatMap((run) => run.parts)
      .map((part) => part.rt ?? part.text)
      .join(''),
  );

  protected readonly otherReadings = computed(() => this.result().question.readings.slice(1));

  /** One entry per distinct kanji of the target span, in order of appearance. */
  protected readonly kanji = computed<KanjiEntryData[]>(() => {
    const glyphs = new Set(Array.from(this.targetText()));
    return [...glyphs].flatMap((glyph) => {
      const entry = this.data.entry(glyph);
      return entry ? [entry] : [];
    });
  });

  /** Splits the translated credit line around the markers. */
  protected creditParts(credit: string): string[] {
    return credit.split(/([\uE000-\uE003])/).filter((part) => part !== '');
  }

  /** Kun'yomi mark the okurigana boundary with '.', shown as a middle dot. */
  protected kun(readings: string[]): string {
    return readings.map((r) => r.replace('.', '・')).join('、');
  }
}
