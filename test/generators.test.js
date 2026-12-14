import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { generateCrossword, generateWordSearch, prepareVocabulary, validateVocabulary, checkWordSearchPlacements } from '../src/index.js';

const sample = JSON.parse(await readFile(new URL('../examples/plants.json', import.meta.url), 'utf8'));

test('vocabulary validation accepts the sample list', () => {
  assert.equal(validateVocabulary(sample.entries).valid, true);
  assert.equal(prepareVocabulary(sample.entries).length, sample.entries.length);
});

test('vocabulary validation rejects normalized duplicates', () => {
  assert.throws(() => prepareVocabulary([
    { word: 'ice-cream', hint: 'A dessert' },
    { word: 'ICE CREAM', hint: 'Another clue' }
  ]), /Duplicate grid entry/);
});

test('word-search generator places and validates every sample word', () => {
  const result = generateWordSearch(sample.entries, {
    rows: 18,
    cols: 18,
    random: () => 0.37
  });
  assert.equal(result.complete, true, JSON.stringify(result.unplaced));
  assert.equal(result.placedCount, sample.entries.length);
  assert.equal(checkWordSearchPlacements(result.grid, result.placements, prepareVocabulary(sample.entries)).valid, true);
});

test('crossword generator returns a structured result and accounts for every word', () => {
  const result = generateCrossword(sample.entries, { gridSize: 31, maxNodes: 50000 });
  assert.equal(result.type, 'crossword');
  assert.equal(result.placedCount + result.unplaced.length, sample.entries.length);
  assert.ok(result.grid.length > 0);
  assert.ok(result.clues.across.length + result.clues.down.length > 0);
});
