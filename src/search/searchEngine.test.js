import { readFileSync } from 'node:fs'
import { describe, expect, it, test } from 'vitest'
import { parseCompanies } from '../data/parseCompanies.js'
import { createSearchEngine } from './searchEngine.js'
import { toWords } from './text.js'

// The tests run on the real file, so they prove what a user will actually see.
const companies = parseCompanies(readFileSync('companies.csv', 'utf8'))
const { search } = createSearchEngine(companies)
const names = (query) => search(query).results.map((r) => r.company.name)
const first = (query) => search(query).results[0]

test('the whole file is loaded unchanged', () => {
  expect(companies).toHaveLength(600)
  expect(companies[0]).toEqual({
    cin: 'U63241UP2023PTC100000',
    name: 'Chandika Textiles Private Limited',
    oldName: '',
    state: 'Uttar Pradesh',
    incorporated: '2023-07-22',
    status: 'Strike Off',
    capital: 14200000,
  })
})

describe('every company can be found', () => {
  it('by its full name', () => {
    for (const company of companies) {
      const top = search(company.name).results.filter((r) => r.company.name === company.name)
      expect(top.map((r) => r.company)).toContain(company)
      expect(first(company.name).company.name.replace(/[()]/g, '')).toBe(
        company.name.replace(/[()]/g, ''),
      )
    }
  })

  it('by its former name', () => {
    for (const company of companies.filter((c) => c.oldName)) {
      const hit = search(company.oldName).results.find((r) => r.company === company)
      expect(hit?.matchedOn, company.oldName).toBe('oldName')
    }
  })

  it('by its full registration number, and by the last six digits', () => {
    for (const company of companies) {
      expect(search(company.cin).results.map((r) => r.company)).toEqual([company])
      expect(search(company.cin.slice(-6)).results.map((r) => r.company)).toContain(company)
    }
  })
})

describe('spelling mistakes', () => {
  // Every kind of single-letter mistake, in every position, of every longer word in the data.
  const words = [...new Set(companies.flatMap((c) => toWords(c.name)))].filter((w) => w.length > 3)

  it.each([
    ['missing letter', (w, i) => w.slice(0, i) + w.slice(i + 1)],
    ['wrong letter', (w, i) => `${w.slice(0, i)}x${w.slice(i + 1)}`],
    ['doubled letter', (w, i) => w.slice(0, i) + w[i] + w.slice(i)],
    ['swapped letters', (w, i) => w.slice(0, i) + (w[i + 1] ?? '') + w[i] + w.slice(i + 2)],
  ])('repairs a %s', (_, damage) => {
    for (const word of words) {
      for (let i = 0; i < word.length; i++) {
        const typo = damage(word, i)
        const found = search(typo).results[0]?.words ?? new Set()
        expect([...found], `${typo} should find ${word}`).toContain(word)
      }
    }
  })

  it.each([
    ['kaveria fods', 'Kaveriya Foods'],
    ['kavri', 'Kaveriya'],
    ['Vasundara chemicals', 'Vasundhra Chemicals'],
    ['zefirus', 'Zephyrus'],
    ['neelgirica foods', 'Nilgirica Foods'],
    ['yeshodip', 'Yashodeep'],
    ['orkidale', 'Orchidale'],
    ['yashodeep ago', 'Yashodeep Agro'],
    ['vasundhra ago', 'Vasundhra Agro'],
    ['blue pek', 'Bluepeak'],
  ])('%s finds %s', (typed, expected) => {
    expect(names(typed)[0]).toContain(expected)
    expect(search(typed).corrections).not.toHaveLength(0)
  })

  it('does not mix in guesses when the spelling is right', () => {
    expect(names('Kaveriya Foods').every((n) => n.startsWith('Kaveriya Foods'))).toBe(true)
    expect(search('Kaveriya Foods').corrections).toEqual([])
  })
})

describe('different ways of typing a name', () => {
  it.each([
    ['blue peak', 'Bluepeak'],
    ['kaveriyatradingprivatelimited', 'Kaveriya Trading Private Limited'],
    ['trading kaveriya', 'Kaveriya Trading'],
    ['KAVERIYA TRADING (P) LTD.', 'Kaveriya Trading Private Limited'],
    ['kaveriya trad', 'Kaveriya Trading'],
  ])('%s finds %s', (typed, expected) => {
    expect(names(typed)[0]).toContain(expected)
  })

  it.each(['M/s Kaveriya Foods Pvt. Ltd.', 'M/S. kaveriya foods', 'Messrs Kaveriya Foods'])(
    '%s gives the same results as the plain name',
    (typed) => expect(names(typed).sort()).toEqual(names('Kaveriya Foods').sort()),
  )

  it('narrows by state and year', () => {
    expect(names('manthan logistics telangana')).toHaveLength(2)
    expect(names('manthan logistics 1997')).toHaveLength(1)
  })

  it('ranks a matching name above a matching state', () => {
    expect(names('west')[0]).toContain('Westbrooke')
  })

  it('ranks the exact legal form first, even when that company is inactive', () => {
    for (const { name } of companies.filter((c) => !c.name.includes('Private'))) {
      expect(names(name)[0].includes('Private'), name).toBe(false)
    }
  })
})

describe('registration numbers', () => {
  const target = 'U63241UP2023PTC100000'
  it.each([
    ['CIN: u63241 up 2023 ptc 100000'],
    ['U63241UP2O23PTC1OOOOO'], // letter O instead of zero
    ['U63241UP2023PTC100009'], // wrong digit
    ['U63241UP2023PTC10000'], // missing digit
    ['L63241UP2023PTC100000'], // prefix changes when a company gets listed
  ])('%s finds the company', (typed) => {
    expect(first(typed).company.cin).toBe(target)
  })

  it('says so when a number does not exist', () => {
    for (const number of ['999999', 'U99999XX2023PTC999999']) {
      expect(search(number)).toMatchObject({ results: [], isNumber: true })
    }
  })
})

describe('nothing to find', () => {
  it.each(['reliance', 'tata motors', 'google', 'infosys', 'hotels', 'finance', 'wipro', '!!!', ' '])(
    '%s returns nothing instead of a bad guess',
    (query) => expect(search(query).results).toEqual([]),
  )

  it('falls back to the words it knows and reports the rest', () => {
    const { results, ignored } = search('kaveriya pharma')
    expect(results.every((r) => r.words.has('kaveriya'))).toBe(true)
    expect(ignored).toEqual(['pharma'])
  })

  it('says so when the words exist but no company has them together', () => {
    expect(search('falconry foods')).toMatchObject({ ignored: [], partial: true })
    expect(search('kaveriya foods').partial).toBe(false)
    expect(search('kaveriya pharma').partial).toBe(false)
  })
})
