import { TestBed } from '@angular/core/testing';

import { KANA_WORDS } from 'app/kana/constants/kana-words.constant';
import { KanaWordStatsService } from './kana-word-stats.service';

describe('KanaWordStatsService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('keys stats by word key and leaves kt.stats untouched', () => {
    const service = TestBed.inject(KanaWordStatsService);
    const word = KANA_WORDS[0];

    service.recordResult(word, true);
    TestBed.tick();

    expect(service.stats()[word.key]).toEqual({ seen: 1, correct: 1 });
    expect(JSON.parse(localStorage.getItem('kt.kana-word-stats') as string)).toEqual({
      [word.key]: { seen: 1, correct: 1 },
    });
    expect(localStorage.getItem('kt.stats')).toBeNull();
  });

  it('carries over stats saved under the old kt.word-stats key', () => {
    const word = KANA_WORDS[0];
    localStorage.setItem('kt.word-stats', JSON.stringify({ [word.key]: { seen: 3, correct: 2 } }));

    const service = TestBed.inject(KanaWordStatsService);

    expect(service.stats()[word.key]).toEqual({ seen: 3, correct: 2 });
    expect(localStorage.getItem('kt.word-stats')).toBeNull();
  });
});
