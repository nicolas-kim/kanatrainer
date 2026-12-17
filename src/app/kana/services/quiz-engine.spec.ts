import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { normalizeAnswer, QuizEngine } from './quiz-engine';

interface Item {
  key: string;
  romaji: string[];
}

const items = (prefix: string, count: number): Item[] =>
  Array.from({ length: count }, (_, i) => ({ key: `${prefix}${i}`, romaji: [`r${i}`] }));

describe('QuizEngine', () => {
  const create = (
    pool: Item[],
    recentWindow: (n: number) => number,
    recordResult: (item: Item, ok: boolean) => void = () => undefined,
  ) => {
    const poolSignal = signal<Item[]>(pool);
    const engine = TestBed.runInInjectionContext(
      () =>
        new QuizEngine<Item>({
          pool: poolSignal,
          keyOf: (i) => i.key,
          weightFor: () => 1,
          recordResult,
          recentWindow,
        }),
    );
    TestBed.tick();
    return { engine, poolSignal };
  };

  it('never redraws an item inside the recent window', () => {
    // Arrange
    const { engine } = create(items('a', 6), () => 3);
    const draws = [engine.current()!.key];

    // Act
    for (let i = 0; i < 50; i++) {
      engine.skip();
      draws.push(engine.current()!.key);
    }

    // Assert
    for (let i = 0; i < draws.length; i++) {
      const span = draws.slice(i, i + 4);
      expect(new Set(span).size).toBe(span.length);
    }
  });

  it('falls back when every candidate is in the recent window', () => {
    // Arrange
    const { engine } = create(items('a', 2), () => 5);
    const draws = [engine.current()!.key];

    // Act
    for (let i = 0; i < 10; i++) {
      engine.next();
      draws.push(engine.current()!.key);
    }

    // Assert
    draws.forEach((key, i) => {
      expect(key).toBeTruthy();
      if (i > 0) {
        expect(key).not.toBe(draws[i - 1]);
      }
    });
  });

  it('redraws when the current key leaves the pool', () => {
    // Arrange
    const { engine, poolSignal } = create(items('a', 3), () => 1);
    const replacement = items('b', 3);

    // Act
    poolSignal.set(replacement);
    TestBed.tick();

    // Assert
    expect(replacement.map((i) => i.key)).toContain(engine.current()!.key);
  });

  it('forgets recent draws when the pool empties', () => {
    // Arrange
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const pool = items('a', 2);
    const { engine, poolSignal } = create(pool, () => 1);
    const lastBeforeEmpty = engine.current()!.key;

    // Act
    poolSignal.set([]);
    TestBed.tick();
    poolSignal.set(pool);
    TestBed.tick();

    // Assert
    expect(engine.current()!.key).toBe(lastBeforeEmpty);
    jest.restoreAllMocks();
  });

  it('submit records via config and advances', () => {
    // Arrange
    const recordResult = jest.fn();
    const { engine } = create(items('a', 3), () => 1, recordResult);
    const item = engine.current()!;

    // Act
    const correct = engine.submit(item.romaji[0]);

    // Assert
    expect(correct).toBe(true);
    expect(recordResult).toHaveBeenCalledWith(item, true);
    expect(engine.score()).toBe(1);
    expect(engine.streak()).toBe(1);
    expect(engine.seen()).toBe(1);
  });

  it('isFinalAnswer waits when another accepted answer extends the input', () => {
    // Arrange
    const { engine } = create([{ key: 'n', romaji: ['n', 'nn'] }], () => 1);

    // Act / Assert
    expect(engine.isFinalAnswer('n')).toBe(false);
    expect(engine.isFinalAnswer('nn')).toBe(true);
  });

  it('checks the answers from answersOf when given', () => {
    const poolSignal = signal<Item[]>([{ key: 'hito', romaji: ['hito'] }]);
    const engine = TestBed.runInInjectionContext(
      () =>
        new QuizEngine<Item>({
          pool: poolSignal,
          keyOf: (i) => i.key,
          weightFor: () => 1,
          recordResult: () => undefined,
          recentWindow: () => 1,
          answersOf: (i) => [...i.romaji, 'ひと', 'ひとつ'],
        }),
    );
    TestBed.tick();

    expect(engine.check('hito')).toBe(true);
    expect(engine.check('ヒト')).toBe(true);
    expect(engine.isFinalAnswer('ひと')).toBe(false);
    expect(engine.isFinalAnswer('ひとつ')).toBe(true);
  });
});

describe('normalizeAnswer', () => {
  it('folds full-width romaji, half-width and full-width katakana', () => {
    expect(normalizeAnswer(' ＳＨＩ ')).toBe('shi');
    expect(normalizeAnswer('ﾋﾄ')).toBe('ひと');
    expect(normalizeAnswer('ジュウ')).toBe('じゅう');
    expect(normalizeAnswer('ひと')).toBe('ひと');
  });
});
