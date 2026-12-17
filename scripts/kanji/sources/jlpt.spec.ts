import fixture from '../__fixtures__/kanji-data.json';
import { parseJlpt } from './jlpt';

describe('parseJlpt', () => {
  it('reads the new JLPT level', () => {
    expect(parseJlpt(fixture).get('人')).toBe(5);
  });

  it('drops kanji without a level', () => {
    expect(parseJlpt({ 亜: { jlpt_new: null } }).has('亜')).toBe(false);
    expect(parseJlpt({ 亜: { jlpt_new: 7 } }).has('亜')).toBe(false);
    expect(parseJlpt({ 亜: {} }).has('亜')).toBe(false);
  });
});
