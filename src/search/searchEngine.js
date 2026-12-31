import { matchWords } from './matchWord.js'
import { LEGAL_WORDS, OPTIONAL_WORDS, editDistance, toWords } from './text.js'

/**
 * Prepares the companies once so that every keystroke is cheap. The key idea is
 * the vocabulary: 600 companies use only about 50 different words, so spelling
 * is checked against those words instead of against every company.
 */
export function createSearchEngine(companies) {
  const entries = companies.map((company) => ({
    company,
    name: toWords(company.name),
    oldName: toWords(company.oldName),
    state: toWords(company.state),
  }))
  const vocabulary = new Set(entries.flatMap((e) => [...e.name, ...e.oldName, ...e.state]))

  return {
    search(query) {
      return searchByNumber(query, entries) ?? searchByWords(query, entries, vocabulary)
    },
  }
}

/**
 * Every search returns:
 *   results:     [{ company, matchedOn: 'name' | 'oldName' | 'number', words, score }]
 *   corrections: [{ typed, meant: [] }]  spelling mistakes that were repaired
 *   ignored:     [typed]                 words no result could satisfy
 *   partial:     true when no company has all the remaining words together
 *   isNumber:    whether the query was read as a registration number
 */

// ---------- Registration number ----------

/** The letters O and I are easily mistaken for 0 and 1, so both are read as digits. */
const readLookalikes = (number) => number.replace(/O/g, '0').replace(/I/g, '1')

const compactNumber = (query) =>
  readLookalikes(
    query.replace(/^\s*cin\b[\s:.-]*/i, '').replace(/[\s./-]/g, '').toUpperCase(),
  )

/** Returns null when the query isn't a registration number, so names are tried next. */
function searchByNumber(query, entries) {
  const number = compactNumber(query)
  if (number.length < 5 || !/\d/.test(number)) return null

  const toResult = ({ company }) => ({ company, matchedOn: 'number', words: new Set(), score: 0 })
  const found = entries.filter((e) => readLookalikes(e.company.cin).includes(number))
  if (found.length > 0) {
    return { results: found.map(toResult), corrections: [], ignored: [], isNumber: true }
  }

  // Five digits near the start is the shape of a registration number, never of a name.
  if (!/^[A-Z]{0,2}\d{5}/.test(number)) return null

  // Look for a mistyped number, but only once enough is typed for "close" to mean something.
  const close = entries.filter(
    ({ company: { cin } }) =>
      number.length >= 12 &&
      (editDistance(number, cin) <= 2 || editDistance(number, cin.slice(0, number.length)) <= 1),
  )
  return {
    results: close.map(toResult),
    corrections: close.length ? [{ typed: number, meant: close.map((e) => e.company.cin) }] : [],
    ignored: [],
    isNumber: true,
  }
}

// ---------- Names, former names and states ----------

function searchByWords(query, entries, vocabulary) {
  const terms = readTerms(query, vocabulary)
  const required = terms.filter((term) => !term.optional)
  if (terms.length === 0) return { results: [], corrections: [], ignored: [], isNumber: false }

  const scored = entries.map((entry) => scoreEntry(entry, terms)).filter((r) => r.found > 0)

  // Normally every required word must match. If no company has them all, keep the
  // ones matching the most words, and report which words had to be ignored.
  const mostFound = Math.max(0, ...scored.map((r) => r.found))
  const results = scored.filter((r) => r.found === mostFound).sort(byBestMatch)
  const used = new Set(results.flatMap((r) => r.usedTerms))
  const ignored = required.filter((term) => !used.has(term))

  return {
    results,
    corrections: terms
      .filter((term) => term.corrected && !term.optional && used.has(term))
      .map((term) => ({ typed: term.typed, meant: [...term.matches.keys()] })),
    ignored: ignored.map((term) => term.typed),
    partial: mostFound > 0 && mostFound < required.length - ignored.length,
    isNumber: false,
  }
}

function readTerms(query, vocabulary) {
  const words = toWords(query)
  const hasDigit = (word) => /\d/.test(word)
  const terms = [
    ...matchWords(words.filter((word) => !hasDigit(word)), vocabulary),
    ...words.filter(hasDigit).map((typed) => ({ typed, isNumber: true, matches: new Map() })),
  ]

  const isOptional = (term) =>
    term.matches.size > 0 && [...term.matches.keys()].every((word) => OPTIONAL_WORDS.has(word))
  // Searching only for "private limited" is still a search, so then nothing is optional.
  const allOptional = terms.every(isOptional)
  return terms.map((term) => ({ ...term, optional: !allOptional && isOptional(term) }))
}

/** A name match beats a state match: "west" means Westbrooke before West Bengal. */
const OUTSIDE_NAME_WEIGHT = 0.8

/** Scores the current and the former name separately and keeps the better one. */
function scoreEntry(entry, terms) {
  const current = scoreName(entry, 'name', terms)
  if (entry.oldName.length === 0) return current
  const former = scoreName(entry, 'oldName', terms)
  if (former.found !== current.found) return former.found > current.found ? former : current
  return former.score > current.score ? former : current
}

function scoreName(entry, field, terms) {
  const nameWords = entry[field]
  const matchedWords = new Set()
  const usedTerms = []
  let found = 0
  let quality = 0
  let optionalFound = 0

  for (const term of terms) {
    const inName = bestWord(term, nameWords)
    const value = inName?.quality ?? matchOutsideName(term, entry) * OUTSIDE_NAME_WEIGHT
    if (value === 0) continue

    usedTerms.push(term)
    if (inName) matchedWords.add(inName.word)
    if (term.optional) optionalFound++
    else {
      found++
      quality += value
    }
  }

  const requiredCount = terms.filter((term) => !term.optional).length
  const optionalCount = terms.length - requiredCount
  const identity = nameWords.filter((word) => !LEGAL_WORDS.has(word))
  const covered = identity.filter((word) => matchedWords.has(word)).length / identity.length
  const legalForm = nameWords.filter((word) => LEGAL_WORDS.has(word))
  const sameLegalForm = optionalCount > 0 && legalForm.every((word) => matchedWords.has(word))

  const score =
    (quality / requiredCount) * 100 + // how well the typed words match
    covered * 20 + // prefer names with nothing extra: "Manthan Steels" over "Manthan Steels India"
    (optionalCount ? (optionalFound / optionalCount) * 5 : 0) + // "India", "Private", "Limited"
    (sameLegalForm ? 3 : 0) + // "X Limited" and "X Private Limited" are different companies
    (field === 'name' ? 2 : 0) // on a tie, the company using the name today comes first

  return { company: entry.company, matchedOn: field, words: matchedWords, usedTerms, found, score }
}

function bestWord(term, words) {
  let best = null
  for (const word of words) {
    const quality = term.matches.get(word)
    if (quality && quality > (best?.quality ?? 0)) best = { word, quality }
  }
  return best
}

/** Lets people add a state or year to narrow a name: "manthan logistics telangana 1997". */
function matchOutsideName(term, entry) {
  if (!term.isNumber) return bestWord(term, entry.state)?.quality ?? 0
  const { cin, incorporated } = entry.company
  const isYear = /^(19|20)\d\d$/.test(term.typed)
  const matches = isYear
    ? incorporated.startsWith(term.typed)
    : cin.includes(term.typed.toUpperCase())
  return matches ? 1 : 0
}

/** Equal scores are common (identical names), so the order after that is fixed. */
function byBestMatch(a, b) {
  const active = (r) => (r.company.status === 'Active' ? 0 : 1)
  return (
    b.score - a.score ||
    active(a) - active(b) ||
    a.company.name.localeCompare(b.company.name) ||
    b.company.incorporated.localeCompare(a.company.incorporated)
  )
}
