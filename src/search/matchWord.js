import { editDistance, soundKey } from './text.js'

/** Small penalty, so that a complete word wins over the start of a longer one. */
const UNFINISHED_WORD = 0.25

/** Longer words may contain more mistakes. Very short ones must be typed correctly. */
function allowedMistakes(length) {
  if (length < 3) return 0
  if (length === 3) return 1
  if (length < 6) return 1 + UNFINISHED_WORD
  return 2.5
}

/** How far a typed word is from a real one. 0.5 means "sounds the same". */
function distanceTo(typed, word) {
  const spelling = editDistance(typed, word)
  const sound = editDistance(soundKey(typed), soundKey(word)) + 0.5
  let distance = Math.min(spelling, sound)

  // The user may still be typing: "kavri" should already find "kaveriya".
  if (typed.length >= 5) {
    for (const length of [typed.length - 1, typed.length, typed.length + 1]) {
      if (length >= word.length) break
      const start = editDistance(typed, word.slice(0, length))
      if (start <= 1) distance = Math.min(distance, start + UNFINISHED_WORD)
    }
  }
  return distance
}

/**
 * Finds which words from the dataset a typed word could mean.
 * Mistakes are only considered when nothing matches as typed, so a correctly
 * spelled search never gets "similar" results mixed in.
 */
export function matchWord(typed, vocabulary) {
  const matches = new Map() // word -> quality between 0 and 1
  for (const word of vocabulary) {
    if (word === typed) matches.set(word, 1)
    else if (word.startsWith(typed)) matches.set(word, 0.9)
  }
  if (matches.size > 0) return { typed, matches, corrected: false }

  let closest = allowedMistakes(typed.length)
  for (const word of vocabulary) {
    const distance = distanceTo(typed, word)
    if (distance > closest) continue
    if (distance < closest) matches.clear()
    closest = distance
    matches.set(word, 0.85 - distance * 0.1)
  }
  return { typed, matches, corrected: matches.size > 0 }
}

/** "kaveriyatrading" -> ["kaveriya", "trading"], or null if it doesn't divide cleanly. */
function splitWord(typed, vocabulary) {
  for (let i = typed.length - 3; i >= 4; i--) {
    const [start, rest] = [typed.slice(0, i), typed.slice(i)]
    if (!vocabulary.has(start)) continue
    if ([...vocabulary].some((word) => word.startsWith(rest))) return [start, rest]
    const more = splitWord(rest, vocabulary)
    if (more) return [start, ...more]
  }
  return null
}

/**
 * Matches every typed word, repairing spaces in the wrong place on the way:
 * "blue peak" is read as "bluepeak" and "kaveriyatrading" as two words.
 */
export function matchWords(typedWords, vocabulary) {
  const result = []
  for (let i = 0; i < typedWords.length; i++) {
    const current = matchWord(typedWords[i], vocabulary)
    const next = typedWords[i + 1] && matchWord(typedWords[i + 1], vocabulary)

    if (next && !vocabulary.has(typedWords[i + 1])) {
      const joined = matchWord(typedWords[i] + typedWords[i + 1], vocabulary)
      // Joining may include a repair ("blue pek"), but not after a complete word: in
      // "vasundhra ago" the second word is a misspelled "agro", not part of the first.
      const mayRepair =
        !vocabulary.has(typedWords[i]) && (next.matches.size === 0 || next.corrected)
      if (joined.matches.size > 0 && (!joined.corrected || mayRepair)) {
        result.push({ ...joined, typed: `${typedWords[i]} ${typedWords[i + 1]}` })
        i++
        continue
      }
    }

    const needsHelp = current.matches.size === 0 || current.corrected
    const parts = needsHelp && splitWord(typedWords[i], vocabulary)
    if (parts) result.push(...parts.map((part) => matchWord(part, vocabulary)))
    else result.push(current)
  }
  return result
}
