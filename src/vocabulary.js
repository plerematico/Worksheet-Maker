/**
 * Shared input model for both puzzle generators.
 * Keep the original spelling for display; use `letters` for grid placement.
 */
export function normalizeEntry(entry, index = 0) {
  if (!entry || typeof entry !== 'object') {
    throw new TypeError(`Vocabulary entry ${index + 1} must be an object.`);
  }

  const word = String(entry.word ?? '').trim();
  const hint = String(entry.hint ?? '').trim();
  const letters = word.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');

  if (!word) throw new Error(`Entry ${index + 1} has no word.`);
  if (letters.length < 2) throw new Error(`"${word}" must contain at least two letters.`);
  if (!hint) throw new Error(`"${word}" has no hint.`);

  return { id: index + 1, word, hint, letters };
}

export function prepareVocabulary(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Provide at least one vocabulary entry.');
  }

  const normalized = entries.map(normalizeEntry);
  const seen = new Set();

  for (const entry of normalized) {
    if (seen.has(entry.letters)) {
      throw new Error(`Duplicate grid entry: "${entry.word}". Words that normalize to the same letters are duplicates.`);
    }
    seen.add(entry.letters);
  }

  return normalized;
}
