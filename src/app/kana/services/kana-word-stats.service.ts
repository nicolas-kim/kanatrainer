import { inject, Injectable } from '@angular/core';

import { LocalStorageService } from 'app/@core/services/local-storage.service';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { SrsStore } from './srs-store';

@Injectable({ providedIn: 'root' })
export class KanaWordStatsService extends SrsStore<KanaWord> {
  constructor() {
    // Key before the Words page became Kana words.
    inject(LocalStorageService).renameKey('kt.word-stats', 'kt.kana-word-stats');
    super('kt.kana-word-stats', (w) => w.key);
  }
}
