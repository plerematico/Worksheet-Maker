import { prepareVocabulary } from './vocabulary.js';

const DIRECTIONS = [
  { name: 'across', dr: 0, dc: 1 },
  { name: 'down', dr: 1, dc: 0 }
];

function makeGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

function isInside(size, row, col) {
  return row >= 0 && row < size && col >= 0 && col < size;
}

function canPlace(grid, entry, row, col, direction, requireCrossing = true) {
  const size = grid.length;
  const { dr, dc } = direction;
  const endRow = row + dr * (entry.letters.length - 1);
  const endCol = col + dc * (entry.letters.length - 1);

  if (!isInside(size, row, col) || !isInside(size, endRow, endCol)) return null;

  // The cells immediately before and after a word must remain empty.
  if (isInside(size, row - dr, col - dc) && grid[row - dr][col - dc] !== null) return null;
  if (isInside(size, endRow + dr, endCol + dc) && grid[endRow + dr][endCol + dc] !== null) return null;

  let crossings = 0;
  for (let i = 0; i < entry.letters.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const existing = grid[r][c];

    if (existing !== null && existing !== entry.letters[i]) return null;
    if (existing === entry.letters[i]) crossings++;

    // A new, non-crossing cell cannot touch another word sideways.
    if (existing === null) {
      const sideCells = dr === 0 ? [[r - 1, c], [r + 1, c]] : [[r, c - 1], [r, c + 1]];
      for (const [sideRow, sideCol] of sideCells) {
        if (isInside(size, sideRow, sideCol) && grid[sideRow][sideCol] !== null) return null;
      }
    }
  }

  if (requireCrossing && crossings === 0) return null;
  return { crossings };
}

function applyPlacement(grid, entry, row, col, direction) {
  const next = cloneGrid(grid);
  for (let i = 0; i < entry.letters.length; i++) {
    next[row + direction.dr * i][col + direction.dc * i] = entry.letters[i];
  }
  return next;
}

function getCandidates(grid, entry) {
  const candidates = new Map();
  const size = grid.length;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) continue;
      for (let i = 0; i < entry.letters.length; i++) {
        if (entry.letters[i] !== grid[r][c]) continue;
        for (const direction of DIRECTIONS) {
          const row = r - direction.dr * i;
          const col = c - direction.dc * i;
          const result = canPlace(grid, entry, row, col, direction);
          if (!result) continue;
          const key = `${row},${col},${direction.name}`;
          candidates.set(key, { row, col, direction, crossings: result.crossings });
        }
      }
    }
  }

  return [...candidates.values()].sort((a, b) => b.crossings - a.crossings);
}

function trimGrid(grid, placements) {
  const occupiedRows = [];
  const occupiedCols = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid.length; c++) {
      if (grid[r][c] !== null) {
        occupiedRows.push(r);
        occupiedCols.push(c);
      }
    }
  }
  const minRow = Math.min(...occupiedRows);
  const maxRow = Math.max(...occupiedRows);
  const minCol = Math.min(...occupiedCols);
  const maxCol = Math.max(...occupiedCols);
  const trimmed = grid.slice(minRow, maxRow + 1).map((row) => row.slice(minCol, maxCol + 1));
  const shifted = placements.map((p) => ({ ...p, row: p.row - minRow, col: p.col - minCol }));
  return { grid: trimmed, placements: shifted };
}

function numberClues(grid, placements) {
  const starts = new Map();
  for (const p of placements) starts.set(`${p.row},${p.col}`, p);
  const ordered = [...starts.entries()].sort((a, b) => {
    const [ar, ac] = a[0].split(',').map(Number);
    const [br, bc] = b[0].split(',').map(Number);
    return ar - br || ac - bc;
  });

  const numberAt = new Map(ordered.map(([key], index) => [key, index + 1]));
  const clues = { across: [], down: [] };
  for (const p of placements) {
    const number = numberAt.get(`${p.row},${p.col}`);
    clues[p.direction].push({ number, id: p.id, word: p.word, hint: p.hint });
  }
  clues.across.sort((a, b) => a.number - b.number);
  clues.down.sort((a, b) => a.number - b.number);

  const numberedGrid = grid.map((row, r) => row.map((cell, c) => {
    if (cell === null) return { letter: null, number: null };
    return { letter: cell, number: numberAt.get(`${r},${c}`) ?? null };
  }));
  return { grid: numberedGrid, clues };
}

/**
 * Generates a crossword using perpendicular intersections.
 * Words that cannot be placed are reported rather than silently discarded.
 */
export function generateCrossword(input, options = {}) {
  const vocabulary = prepareVocabulary(input);
  const size = options.gridSize ?? 31;
  const maxNodes = options.maxNodes ?? 30000;
  if (!Number.isInteger(size) || size < 5 || size > 101) throw new Error('gridSize must be an integer from 5 to 101.');

  const ordered = [...vocabulary].sort((a, b) => b.letters.length - a.letters.length);
  const first = ordered[0];
  let grid = makeGrid(size);
  const firstRow = Math.floor(size / 2);
  const firstCol = Math.floor((size - first.letters.length) / 2);
  const firstDirection = DIRECTIONS[0];
  if (!canPlace(grid, first, firstRow, firstCol, firstDirection, false)) {
    throw new Error(`The longest word (${first.word}) does not fit in the selected grid.`);
  }
  grid = applyPlacement(grid, first, firstRow, firstCol, firstDirection);
  const placements = [{ ...first, row: firstRow, col: firstCol, direction: 'across' }];
  const remaining = ordered.slice(1);
  let visitedNodes = 0;

  function search(currentGrid, currentPlacements, pending) {
    if (pending.length === 0) return { grid: currentGrid, placements: currentPlacements };
    if (visitedNodes++ >= maxNodes) return null;

    // Choose the word with the fewest legal positions (fail-fast search).
    let chosenIndex = -1;
    let chosenCandidates = null;
    for (let i = 0; i < pending.length; i++) {
      const candidates = getCandidates(currentGrid, pending[i]);
      if (chosenCandidates === null || candidates.length < chosenCandidates.length) {
        chosenIndex = i;
        chosenCandidates = candidates;
      }
      if (candidates.length === 0) break;
    }
    if (!chosenCandidates?.length) return null;

    const entry = pending[chosenIndex];
    const nextPending = pending.filter((_, index) => index !== chosenIndex);
    for (const candidate of chosenCandidates) {
      const nextGrid = applyPlacement(currentGrid, entry, candidate.row, candidate.col, candidate.direction);
      const result = search(nextGrid, [...currentPlacements, {
        ...entry, row: candidate.row, col: candidate.col, direction: candidate.direction.name
      }], nextPending);
      if (result) return result;
    }
    return null;
  }

  const result = search(grid, placements, remaining);
  const finalGrid = result?.grid ?? grid;
  const finalPlacements = result?.placements ?? placements;
  const placedIds = new Set(finalPlacements.map((p) => p.id));
  const unplaced = vocabulary.filter((entry) => !placedIds.has(entry.id)).map(({ id, word, hint }) => ({ id, word, hint }));
  const trimmed = trimGrid(finalGrid, finalPlacements);
  const numbered = numberClues(trimmed.grid, trimmed.placements);

  return {
    type: 'crossword',
    complete: unplaced.length === 0,
    grid: numbered.grid,
    clues: numbered.clues,
    placements: trimmed.placements.map(({ id, word, letters, row, col, direction }) => ({ id, word, letters, row, col, direction })),
    placedCount: finalPlacements.length,
    totalCount: vocabulary.length,
    unplaced,
    search: { visitedNodes, maxNodes }
  };
}
