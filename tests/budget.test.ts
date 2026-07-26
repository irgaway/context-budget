import test from 'node:test';
import assert from 'node:assert/strict';
import { allocate } from '../src/budget.ts';
import { parseIni } from '../src/ini.ts';
import { planFromIni } from '../src/cli.ts';

test('parseIni reads sections and ignores comments', () => {
  const sections = parseIni('# note\n[system]\nweight = 2\n\n[context]\nmin = 100\n');
  assert.equal(sections.length, 2);
  assert.equal(sections[0].name, 'system');
  assert.equal(sections[0].values.weight, '2');
  assert.equal(sections[1].values.min, '100');
});

test('allocate fills the exact window', () => {
  const rows = allocate([
    { name: 'system', weight: 1, min: 100 },
    { name: 'context', weight: 3, min: 100 },
    { name: 'answer', weight: 1, min: 50 },
  ], 1000);
  assert.equal(rows.reduce((sum, row) => sum + row.tokens, 0), 1000);
  assert.equal(rows[0].tokens, 250);
});

test('allocate respects maximum caps', () => {
  const rows = allocate([
    { name: 'small', weight: 1, min: 0, max: 50 },
    { name: 'large', weight: 9, min: 0 },
  ], 1000);
  assert.equal(rows[0].tokens, 50);
  assert.equal(rows[1].tokens, 950);
});

test('planFromIni applies defaults', () => {
  const rows = planFromIni('[system]\nweight = 1\nmin = 100\n[context]\nweight = 3\n', 600);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].tokens, 225);
  assert.equal(rows[1].tokens, 375);
});

test('allocate rejects a window below minimums', () => {
  assert.throws(
    () => allocate([{ name: 'a', weight: 1, min: 700 }], 600),
    /minimums need/,
  );
});
