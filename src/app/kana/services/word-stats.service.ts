import { Injectable } from '@angular/core';

import { Word } from 'app/kana/models/word.model';
import { SrsStore } from './srs-store';

@Injectable({ providedIn: 'root' })
export class WordStatsService extends SrsStore<Word> {
  constructor() {
    super('kt.word-stats', (w) => w.key);
  }
}
