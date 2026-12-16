import { Injectable } from '@angular/core';

import { KanaChar } from 'app/kana/models/kana-char.model';
import { SrsStore } from './srs-store';

@Injectable({ providedIn: 'root' })
export class SrsStatsService extends SrsStore<KanaChar> {
  constructor() {
    super('kt.stats', (c) => c.glyph);
  }
}
