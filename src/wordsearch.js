import { prepareVocabulary } from './vocabulary.js';

const DIRECTIONS = [
  { name: 'right', dr: 0, dc: 1 },
  { name: 'left', dr: 0, dc: -1 },
  { name: 'down', dr: 1, dc: 0 },
  { name: 'up', dr: -1, dc: 0 },
  { name: 'down-right', dr: 1, dc: 1 },
  { name: 'down-left', dr: 1, dc: -1 },
  { name: 'up-right', dr: -1, dc: 1 },
  { name: 'up-left', dr: -1, dc: -1 }
];

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function fits(grid, letters, row, col, direction) {
  const rows = grid.length;
  const cols = grid[0].length;
  const endRow = row + direction.dr * (letters.length - 1);
  const endCol = col + direction.dc * (letters.length - 1);
  if (endRow < 0 || endRow >= rows || endCol < 0 || endCol >= cols) return false;

  for (let i = 0; i < letters.length; i++) {
    const r = row + direction.dr * i;
    const c = col + direction.dc * i;
    if (grid[r][c] !== '' && grid[r][c] !== letters[i]) return false;
  }
  return true;
}

function place(grid, letters, row, col, direction) {
  const next = grid.map((line) => line.slice());
  for (let i = 0; i < letters.length; i++) {
    next[row + direction.dr * i][col + direction.dc * i] = letters[i];
  }
  return next;
}

/** Generates a word search and records exact answer coordinates. */
export function generateWordSearch(input, options = {}) {
  const vocabulary = prepareVocabulary(input);
  const rows = options.rows ?? 15;
  const cols = options.cols ?? 15;
  const allowBackwards = options.allowBackwards ?? true;
  const allowDiagonal = options.allowDiagonal ?? true;
  const maxNodes = options.maxNodes ?? 50000;
  const random = options.random ?? Math.random;

  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 5 || cols < 5 || rows > 50 || cols > 50) {
    throw new Error('rows and cols must be integers from 5 to 50.');
  }

  let directions = DIRECTIONS.filter((direction) => {
    const backwards = direction.name.includes('left') || direction.name === 'up';
    const diagonal = direction.dr !== 0 && direction.dc !== 0;
    return (allowBackwards || !backwards) && (allowDiagonal || !diagonal);
  });

  const ordered = [...vocabulary].sort((a, b) => b.letters.length - a.letters.length);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(''));
  let visitedNodes = 0;

  function search(currentGrid, index, placements) {
    if (index === ordered.length) return { grid: currentGrid, placements };
    if (visitedNodes++ >= maxNodes) return null;

    const entry = ordered[index];
    const possible = [];
    for (const direction of directions) {
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          if (fits(currentGrid, entry.letters, row, col, direction)) {
            possible.push({ row, col, direction });
          }
        }
      }
    }

    for (const candidate of shuffle(possible, random)) {
      const nextGrid = place(currentGrid, entry.letters, candidate.row, candidate.col, candidate.direction);
      const result = search(nextGrid, index + 1, [...placements, {
        id: entry.id,
        word: entry.word,
        letters: entry.letters,
        row: candidate.row,
        col: candidate.col,
        dr: candidate.direction.dr,
        dc: candidate.direction.dc,
        direction: candidate.direction.name
      }]);
      if (result) return result;
    }
    return null;
  }

  const result = search(grid, 0, []);
  const solvedGrid = result?.grid ?? grid;
  const placements = result?.placements ?? [];
  const placedIds = new Set(placements.map((placement) => placement.id));
  const unplaced = vocabulary.filter((entry) => !placedIds.has(entry.id)).map(({ id, word, hint }) => ({ id, word, hint }));
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const filledGrid = solvedGrid.map((line) => line.map((cell) => cell || alphabet[Math.floor(random() * alphabet.length)]));

  return {
    type: 'wordsearch',
    complete: unplaced.length === 0,
    grid: filledGrid,
    placements,
    wordList: vocabulary.map(({ id, word }) => ({ id, word })),
    placedCount: placements.length,
    totalCount: vocabulary.length,
    unplaced,
    search: { visitedNodes, maxNodes }
  };
}
