import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { parseCompanies } from '../data/parseCompanies.js'
import { formatDate, formatRupees, formatRupeesShort } from './format.js'
import { queryProblem } from './queryProblem.js'
import { applyFilters, countOptions, sortResults } from './results.js'
import { createNameIndex } from './similar.js'

const companies = parseCompanies(readFileSync('companies.csv', 'utf8'))
const all = companies.map((company) => ({ company }))
const none = { states: [], statuses: [] }

test('filters: options in one group widen, the two groups narrow each other', () => {
  expect(applyFilters(all, none)).toHaveLength(600)
  expect(applyFilters(all, { ...none, states: ['Delhi'] })).toHaveLength(70)
  expect(applyFilters(all, { ...none, states: ['Delhi', 'Kerala'] })).toHaveLength(122)
  const both = applyFilters(all, { states: ['Delhi'], statuses: ['Active'] })
  expect(both.every((r) => r.company.state === 'Delhi' && r.company.status === 'Active')).toBe(true)
})

test('the count next to an option is what selecting it gives', () => {
  const counts = countOptions(all, { states: ['Delhi'], statuses: ['Active'] })
  const kerala = applyFilters(all, { states: ['Kerala'], statuses: ['Active'] })
  expect(counts.states.Kerala).toBe(kerala.length)
})

test('sorting does not change the original order', () => {
  const sorted = sortResults(all, 'oldest')
  expect(sorted[0].company.incorporated).toBe('1985-01-05')
  expect(all[0].company).toBe(companies[0])
})

test('warns about twins, and about companies that used the name before', () => {
  const { similarTo, sameNameCount } = createNameIndex(companies)
  const byCin = (cin) => companies.find((c) => c.cin === cin)
  const manthanSteels = byCin('U87474KA2021PLC101918')
  expect(similarTo(manthanSteels).map((c) => c.oldName)).toContain('Manthan Steels Pvt Ltd')
  expect(sameNameCount(byCin('U63241UP2023PTC100000'))).toBe(3)
  for (const company of companies) expect(similarTo(company)).not.toContain(company)
})

test('formats money and dates the Indian way', () => {
  expect(formatRupees(14200000)).toBe('₹1,42,00,000')
  expect(formatRupeesShort(14200000)).toBe('₹1.42 crore')
  expect(formatRupeesShort(200000)).toBe('₹2 lakh')
  expect(formatDate('2023-07-22')).toBe('22 Jul 2023')
})

test('recognises searches that cannot be answered', () => {
  for (const blank of ['', '   ', '\t\n']) expect(queryProblem(blank)).toBe('blank')
  expect(queryProblem('a'.repeat(100))).toBeNull()
  expect(queryProblem('  ' + 'a'.repeat(100) + '  ')).toBeNull()
  expect(queryProblem('a'.repeat(101))).toBe('too-long')
  expect(queryProblem('!!! ??')).toBe('only-symbols')
  expect(queryProblem('कावेरिया')).toBe('other-script')
})

test('never blocks a real name or number', () => {
  for (const { name, oldName, cin } of companies) {
    for (const text of [name, oldName, cin].filter(Boolean)) expect(queryProblem(text)).toBeNull()
  }
})
