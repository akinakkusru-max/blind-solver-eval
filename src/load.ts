import { readFileSync } from 'node:fs';
import type { Item } from './types.js';

/** RFC 4180-style CSV: commas, double-quoted fields, "" escapes, newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== '')) rows.push(row);
  return rows;
}

/**
 * Turn a key cell into a 0-based index. Accepts a letter (A, b), a 1-based
 * number (1-4), or the exact text of the correct option.
 */
export function parseKey(raw: string, options: string[], where: string): number {
  const k = raw.trim();
  if (/^[A-Za-z]$/.test(k)) {
    const i = k.toUpperCase().charCodeAt(0) - 65;
    if (i < options.length) return i;
  }
  if (/^\d+$/.test(k)) {
    const i = Number(k) - 1;
    if (i >= 0 && i < options.length) return i;
  }
  const byText = options.findIndex((o) => o.trim() === k);
  if (byText >= 0) return byText;
  throw new Error(`${where}: key "${raw}" is not a letter, a 1-based number or one of the options`);
}

/**
 * CSV columns (header row required, case-insensitive):
 *   id (optional), stem, option columns (any header starting with "option" or a single letter A-H), key
 */
export function itemsFromCsv(text: string): Item[] {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error('CSV is empty');
  const cols = header.map((h) => h.trim().toLowerCase());
  const stemCol = cols.indexOf('stem') >= 0 ? cols.indexOf('stem') : cols.indexOf('question');
  const keyCol = cols.indexOf('key') >= 0 ? cols.indexOf('key') : cols.indexOf('answer');
  const idCol = cols.indexOf('id');
  const optCols = cols.map((c, i) => (/^option/.test(c) || /^[a-h]$/.test(c) ? i : -1)).filter((i) => i >= 0);
  if (stemCol < 0 || keyCol < 0 || optCols.length < 2) {
    throw new Error('CSV needs a "stem" (or "question") column, a "key" (or "answer") column and at least two option columns');
  }
  return rows.map((r, n) => {
    const line = n + 2;
    const options = optCols.map((i) => (r[i] ?? '').trim()).filter((o) => o !== '');
    if (options.length < 2) throw new Error(`line ${line}: fewer than two options`);
    const id = idCol >= 0 && r[idCol]?.trim() ? r[idCol]!.trim() : `row${line}`;
    return { id, stem: (r[stemCol] ?? '').trim(), options, key: parseKey(r[keyCol] ?? '', options, `line ${line}`) };
  });
}

export function loadItems(path: string): Item[] {
  const text = readFileSync(path, 'utf8');
  const items: Item[] = path.toLowerCase().endsWith('.csv') ? itemsFromCsv(text) : JSON.parse(text);
  for (const it of items) {
    if (!Array.isArray(it.options) || it.key < 0 || it.key >= it.options.length) {
      throw new Error(`${it.id}: key ${it.key} is outside the ${it.options?.length ?? 0} options`);
    }
  }
  return items;
}
