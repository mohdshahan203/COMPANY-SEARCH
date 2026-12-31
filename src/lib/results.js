/** Plain functions that filter, count and sort search results. */

export function applyFilters(results, { states, statuses }) {
  return results.filter(
    ({ company }) =>
      (states.length === 0 || states.includes(company.state)) &&
      (statuses.length === 0 || statuses.includes(company.status)),
  )
}

/**
 * Counts shown next to each option. A group ignores its own selection, so the
 * number always answers "how many would I get if I picked this one?".
 */
export function countOptions(results, { states, statuses }) {
  const count = (list, field) => {
    const totals = {}
    for (const { company } of list) totals[company[field]] = (totals[company[field]] ?? 0) + 1
    return totals
  }
  return {
    states: count(applyFilters(results, { states: [], statuses }), 'state'),
    statuses: count(applyFilters(results, { states, statuses: [] }), 'status'),
  }
}

export const SORT_OPTIONS = {
  relevance: 'Best match',
  name: 'Name A–Z',
  newest: 'Newest first',
  oldest: 'Oldest first',
  capital: 'Highest capital',
}

const comparators = {
  name: (a, b) => a.name.localeCompare(b.name),
  newest: (a, b) => b.incorporated.localeCompare(a.incorporated),
  oldest: (a, b) => a.incorporated.localeCompare(b.incorporated),
  capital: (a, b) => b.capital - a.capital,
}

export function sortResults(results, sort) {
  const compare = comparators[sort]
  return compare ? [...results].sort((a, b) => compare(a.company, b.company)) : results
}
