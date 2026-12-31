/** The longest name in the data has 45 characters, and a CIN has 21. */
export const MAX_QUERY_LENGTH = 100

/**
 * Finds searches that cannot give a sensible answer, so the page can say what is wrong
 * instead of a general "nothing found". Returns null when the search is fine.
 */
export function queryProblem(query) {
  const text = query.trim()
  if (text === '') return 'blank'
  if (text.length > MAX_QUERY_LENGTH) return 'too-long'
  if (/[a-z0-9]/i.test(text)) return null
  return /\p{L}/u.test(text) ? 'other-script' : 'only-symbols'
}
