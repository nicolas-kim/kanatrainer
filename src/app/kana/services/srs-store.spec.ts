import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SrsStore, srsWeight } from './srs-store';

@Injectable()
class TestStore extends SrsStore<{ id: string }> {
  constructor() {
    super('kt.test', (i) => i.id);
  }
}

describe('SrsStore', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [TestStore] });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('computes the draw weight', () => {
    expect(srsWeight({ seen: 0, correct: 0 })).toBeCloseTo(0.55);
    expect(srsWeight({ seen: 8, correct: 8 })).toBeCloseTo(0.05 + 1 - 9 / 10);
  });

  it('records under keyOf(item)', () => {
    const store = TestBed.inject(TestStore);
    store.recordResult({ id: 'x' }, true);
    expect(store.stats()).toEqual({ x: { seen: 1, correct: 1 } });
  });

  it('persists to its own storage key', () => {
    const store = TestBed.inject(TestStore);
    store.recordResult({ id: 'x' }, true);
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem('kt.test') as string)).toEqual({
      x: { seen: 1, correct: 1 },
    });
  });

  it('drops invalid stored entries', () => {
    localStorage.setItem(
      'kt.test',
      JSON.stringify({ a: { seen: 1, correct: 2 }, b: { seen: 2, correct: 1 } }),
    );
    const store = TestBed.inject(TestStore);
    expect(store.stats()).toEqual({ b: { seen: 2, correct: 1 } });
  });
});
