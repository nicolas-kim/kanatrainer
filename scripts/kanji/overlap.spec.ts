import { contentWords, glossOverlap } from './overlap';

describe('contentWords', () => {
  it('lowercases, splits on non-letters and drops stopwords and single letters', () =>
    expect([...contentWords("I think I'm going to throw up, (e.g. Tom's) etc.")]).toEqual([
      'think',
      'going',
      'throw',
      'tom',
    ]));
});

describe('glossOverlap', () => {
  const words = contentWords('The floor is cold.');

  it('counts the distinct shared words and the first sense that has one', () =>
    expect(glossOverlap(['bed; bedding', 'floor; floor cover'], words)).toEqual({
      count: 1,
      firstSense: 1,
    }));

  it('gives count 0 when nothing is shared', () =>
    expect(glossOverlap(['bed; bedding'], words)).toEqual({ count: 0, firstSense: -1 }));
});
