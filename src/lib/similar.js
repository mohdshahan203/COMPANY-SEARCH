import { OPTIONAL_WORDS, toWords } from '../search/text.js'

/** Equal when only "Pvt Ltd", brackets or capitals differ. */
const fullKey = (name) => toWords(name).join(' ')

/** Also equal when "India", "Private" or "Limited" differ. */
const looseKey = (name) =>
  toWords(name)
    .filter((word) => !OPTIONAL_WORDS.has(word))
    .join(' ')

/** Finds companies that are easy to mix up. */
export function createNameIndex(companies) {
  const byFullName = Map.groupBy(companies, (c) => fullKey(c.name))
  const byLooseName = Map.groupBy(companies, (c) => looseKey(c.name))
  const byFormerName = Map.groupBy(
    companies.filter((c) => c.oldName),
    (c) => looseKey(c.oldName),
  )

  return {
    sameNameCount: (company) => byFullName.get(fullKey(company.name)).length,

    /** Exact twins first, then similar names, then companies that used this name before. */
    similarTo(company) {
      const isTwin = (other) => fullKey(other.name) === fullKey(company.name)
      const current = byLooseName.get(looseKey(company.name))
      const former = byFormerName.get(looseKey(company.name)) ?? []
      const ordered = [
        ...current.filter(isTwin),
        ...current.filter((other) => !isTwin(other)),
        ...former,
      ]
      return [...new Set(ordered)].filter((other) => other !== company)
    },
  }
}
