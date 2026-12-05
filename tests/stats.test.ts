import { describe, expect, it } from 'vitest';
import { binomialTail, chanceRate, judge } from '../src/stats.js';
import { expectedHit, surfaceBots, uniqueHit } from '../src/surface.js';
import type { Item } from '../src/types.js';

describe('stats', () => {
  it('chance is the mean of 1/n', () => {
    expect(chanceRate([4, 4])).toBe(0.25);
    expect(chanceRate([2, 4])).toBeCloseTo(0.375);
  });

  it('binomial tail matches hand-computed values', () => {
    expect(binomialTail(10, 10, 0.5)).toBeCloseTo(1 / 1024, 10);
    expect(binomialTail(0, 10, 0.5)).toBe(1);
    expect(binomialTail(1, 1, 0.25)).toBeCloseTo(0.25);
  });

  it('a lucky small sample does not count as a leak', () => {
    // 2/4 is 50% vs 25% chance, but four trials cannot rule out luck.
    expect(judge('x', 2, 4, 0.25).leaks).toBe(false);
    expect(judge('x', 30, 40, 0.25).leaks).toBe(true);
  });
});

describe('surface bots', () => {
  const item: Item = { id: 'x', stem: 'Как тебя зовут?', options: ['Да.', 'Меня зовут Анна.', 'Нет.', 'Ок.'], key: 1 };
  const bot = (name: string) => surfaceBots.find((b) => b.name === name)!;

  it('longest-option and stem-overlap find the obvious answer', () => {
    expect(bot('longest-option').pick(item)).toEqual([1]);
    expect(bot('stem-overlap').pick(item)).toEqual([1]);
  });

  it('ties share the credit', () => {
    expect(expectedHit([0, 1], 1)).toBe(0.5);
    expect(uniqueHit([0, 1], 1)).toBe(false);
  });

  it('stem-overlap abstains (all tied) when nothing overlaps', () => {
    const plain: Item = { id: 'y', stem: 'Я ___ дома.', options: ['был', 'было', 'была', 'были'], key: 0 };
    expect(bot('stem-overlap').pick(plain)).toEqual([0, 1, 2, 3]);
  });
});
