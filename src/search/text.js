/** Different ways of writing the same word. */
const ALIASES = { pvt: 'private', pte: 'private', ltd: 'limited' }

/** Words that say what kind of company it is, not which company it is. */
export const LEGAL_WORDS = new Set(['private', 'limited'])

/** Words people often leave out. They help ranking but are never required. */
export const OPTIONAL_WORDS = new Set([...LEGAL_WORDS, 'india'])

/**
 * "Kaveriya Foods (India) Pvt. Ltd." -> ["kaveriya", "foods", "india", "private", "limited"]
 * Used on both the data and the query, so the two are always comparable.
 */
export function toWords(text) {
  return text
    .toLowerCase()
    .replace(/^\s*(m\s*\/\s*s|messrs)\b/, ' ') // "M/s Kaveriya Foods", a form of address
    .replace(/\(\s*p\s*\)|\bp\b(?=[\s.]*(ltd|limited))/g, ' private ') // "(P) Ltd"
    .replace(/\(\s*i\s*\)/g, ' india ') // "(I) Pvt Ltd"
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((word) => ALIASES[word] ?? word)
}

/**
 * Reduces a word to roughly how it sounds, because Indian names have many
 * accepted English spellings: Vasundhra/Vasundara, Zephyrus/Zefirus.
 */
export function soundKey(word) {
  return word
    .replace(/ph/g, 'f')
    .replace(/([bcdgjkst])h/g, '$1')
    .replace(/ck/g, 'k')
    .replace(/w/g, 'v')
    .replace(/y/g, 'i')
    .replace(/ee/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/(.)\1+/g, '$1')
}

/**
 * Number of single-letter mistakes between two words: a missing, extra or wrong
 * letter, or two neighbours swapped (Damerau-Levenshtein distance).
 */
export function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 0; j <= b.length; j++) rows[0][j] = j

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const wrongLetter = a[i - 1] === b[j - 1] ? 0 : 1
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1, // extra letter
        rows[i][j - 1] + 1, // missing letter
        rows[i - 1][j - 1] + wrongLetter,
      )
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      if (swapped) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}
