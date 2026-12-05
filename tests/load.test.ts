import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runRulesOnly } from '../src/audit.js';
import { itemsFromCsv, parseCsv, parseKey } from '../src/load.js';

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, commas and newlines inside quotes', () => {
    const rows = parseCsv('a,b\n"x, y","he said ""hi"""\n"multi\nline",z\r\n');
    expect(rows).toEqual([['a', 'b'], ['x, y', 'he said "hi"'], ['multi\nline', 'z']]);
  });

  it('skips blank lines and a byte-order mark', () => {
    expect(parseCsv('﻿a\n\n\nb\n')).toEqual([['a'], ['b']]);
  });
});

describe('parseKey', () => {
  const opts = ['goes', 'go', 'going', 'gone'];
  it('accepts a letter, a 1-based number or the option text', () => {
    expect(parseKey('A', opts, 'x')).toBe(0);
    expect(parseKey('c', opts, 'x')).toBe(2);
    expect(parseKey('2', opts, 'x')).toBe(1);
    expect(parseKey('gone', opts, 'x')).toBe(3);
  });
  it('rejects a key that points nowhere, instead of guessing', () => {
    expect(() => parseKey('E', opts, 'line 3')).toThrow(/line 3/);
    expect(() => parseKey('5', opts, 'line 3')).toThrow();
  });
});

describe('itemsFromCsv + rules-only mode', () => {
  const items = itemsFromCsv(readFileSync('examples/sample.csv', 'utf8'));

  it('reads the sample file', () => {
    expect(items).toHaveLength(4);
    expect(items.map((i) => i.key)).toEqual([0, 0, 1, 1]);
  });

  it('flags only the give-away items in the sample', () => {
    const flagged = runRulesOnly(items).verdicts.filter((v) => v.flags.length).map((v) => v.id);
    expect(flagged).toEqual(['2', '4']);
  });

  it('refuses a CSV without a key column', () => {
    expect(() => itemsFromCsv('stem,A,B\nq,x,y\n')).toThrow(/key/);
  });
});
