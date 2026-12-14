# Puzzle Worksheet Generator

An independent JavaScript project for generating a crossword and a word search from one shared vocabulary list. The long-term output is a two-page PDF designed for duplex printing: crossword on the front, word search on the back.

## Current status: Milestone 1 — generation core

Included:
- Shared vocabulary input (`word` + `hint`).
- Crossword placement using perpendicular intersections and backtracking.
- Word-search placement with configurable directions and backtracking.
- Explicit reporting of words that could not be placed.
- Word-search answer coordinates.
- Automated tests.

Not included yet:
- Browser interface.
- PDF generation and page layout.
- Crossword answer-key rendering.
- Batch generation.

## Requirements

Node.js 20 or later is recommended for local development and tests. The generation modules use browser-compatible JavaScript and have no runtime dependencies.

## Run tests

```bash
npm test
```

## Try the generators

```js
import { readFile } from 'node:fs/promises';
import { generateCrossword, generateWordSearch } from './src/index.js';

const data = JSON.parse(await readFile('./examples/plants.json', 'utf8'));
const crossword = generateCrossword(data.entries);
const wordSearch = generateWordSearch(data.entries, { rows: 18, cols: 18 });

console.log(crossword);
console.log(wordSearch);
```

## Vocabulary format

```json
[
  { "word": "PHOTOSYNTHESIS", "hint": "How plants produce their own food" },
  { "word": "OXYGEN", "hint": "A gas released by plants" }
]
```

The original spelling is retained for display. Grid placement currently normalizes words to A–Z letters, removing spaces, punctuation, and diacritics. Two entries that normalize to the same letter sequence are rejected as duplicates.

## Design principles

1. Both puzzle generators consume the same vocabulary data.
2. The generators do not silently claim success when words are missing.
3. The generation engine is separate from the future UI and PDF renderer.
4. No external puzzle-generation service is used.
