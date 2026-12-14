export function validateVocabulary(entries) {
  const errors = [];
  const seen = new Set();

  if (!Array.isArray(entries) || entries.length === 0) {
    return { valid: false, errors: ['The vocabulary list is empty.'] };
  }

  entries.forEach((entry, index) => {
    const label = `Entry ${index + 1}`;
    if (!entry || typeof entry !== 'object') {
      errors.push(`${label} must be an object.`);
      return;
    }
    const word = String(entry.word ?? '').trim();
    const hint = String(entry.hint ?? '').trim();
    const letters = word.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
    if (!word) errors.push(`${label} is missing a word.`);
    if (letters.length < 2) errors.push(`${label} must contain at least two letters.`);
    if (!hint) errors.push(`${label} (${word || 'unnamed'}) is missing a hint.`);
    if (letters && seen.has(letters)) errors.push(`${label} duplicates another word after normalization: ${word}.`);
    if (letters) seen.add(letters);
  });

  return { valid: errors.length === 0, errors };
}

export function checkWordSearchPlacements(grid, placements, vocabulary) {
  const errors = [];
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const byId = new Map(placements.map((placement) => [placement.id, placement]));

  for (const entry of vocabulary) {
    const placement = byId.get(entry.id);
    if (!placement) {
      errors.push(`Word not placed: ${entry.word}`);
      continue;
    }
    for (let i = 0; i < entry.letters.length; i++) {
      const row = placement.row + placement.dr * i;
      const col = placement.col + placement.dc * i;
      if (row < 0 || row >= rows || col < 0 || col >= cols || grid[row][col] !== entry.letters[i]) {
        errors.push(`Incorrect placement for ${entry.word}.`);
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
