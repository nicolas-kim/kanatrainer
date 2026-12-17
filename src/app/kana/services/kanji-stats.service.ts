import { Injectable } from '@angular/core';

import { SrsStore } from './srs-store';

@Injectable({ providedIn: 'root' })
export class KanjiStatsService extends SrsStore<{ kanji: string }> {
  constructor() {
    super('kt.kanji-stats', (k) => k.kanji);
  }
}
