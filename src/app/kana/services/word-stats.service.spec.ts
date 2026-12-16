import { TestBed } from '@angular/core/testing';

import { WORDS } from 'app/kana/constants/words.constant';
import { WordStatsService } from './word-stats.service';

describe('WordStatsService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('keys stats by word key and leaves kt.stats untouched', () => {
    const service = TestBed.inject(WordStatsService);
    const word = WORDS[0];

    service.recordResult(word, true);
    TestBed.tick();

    expect(service.stats()[word.key]).toEqual({ seen: 1, correct: 1 });
    expect(JSON.parse(localStorage.getItem('kt.word-stats') as string)).toEqual({
      [word.key]: { seen: 1, correct: 1 },
    });
    expect(localStorage.getItem('kt.stats')).toBeNull();
  });
});
