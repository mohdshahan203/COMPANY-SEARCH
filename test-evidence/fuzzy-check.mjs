// Counts wrong results (false positives) and missed results (false negatives) of the search.
// Run from the project folder:  node test-evidence/fuzzy-check.mjs
//
// The expected answer never comes from the app's search code. It is worked out here from the CSV:
// a company is RELATED if its current or its former name contains all the words that were meant.
import { readFileSync, writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { parseCompanies } from '../src/data/parseCompanies.js'
import { createSearchEngine } from '../src/search/searchEngine.js'

const csv = readFileSync('companies.csv', 'utf8')
const { search } = createSearchEngine(parseCompanies(csv))

// ---------- Expected answers, from a separate and simpler reading of the CSV ----------
const words = (name) =>
  name.toLowerCase().replace(/[().]/g, ' ').split(/\s+/).filter(Boolean)
    .map((w) => ({ pvt: 'private', ltd: 'limited' })[w] ?? w)
const rows = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((line) => {
  const [cin, name, oldName] = line.split(',')
  return { cin, name, names: [words(name), words(oldName)] }
})
const related = (meant) =>
  new Set(rows.filter((r) => r.names.some((n) => meant.every((w) => n.includes(w)))).map((r) => r.cin))

const LEGAL = new Set(['private', 'limited', 'india'])
const vocabulary = [...new Set(rows.flatMap((r) => r.names.flat()))].filter((w) => !LEGAL.has(w))
const firstTwo = (names) => [...new Set(names.filter((n) => n.length).map((n) => n.slice(0, 2).join(' ')))].map((p) => p.split(' '))
const currentPairs = firstTwo(rows.map((r) => r.names[0]))
const pairs = firstTwo(rows.flatMap((r) => r.names)) // current and former names
const exists = new Set(pairs.map((p) => p.join(' ')))
const missingPairs = [...new Set(pairs.map((p) => p[0]))].flatMap((a) => [...new Set(pairs.map((p) => p[1]))].map((b) => [a, b])).filter(([a, b]) => !exists.has(a + ' ' + b) && related([a, b]).size === 0)

// ---------- Ways to misspell ----------
const KEYS = { q: 'wa', w: 'qes', e: 'wrd', r: 'etf', t: 'ryg', y: 'tuh', u: 'yij', i: 'uok', o: 'ipl', p: 'ol', a: 'qsz', s: 'adwx', d: 'sfec', f: 'dgrv', g: 'fhtb', h: 'gjyn', j: 'hkum', k: 'jlim', l: 'kop', z: 'asx', x: 'zsc', c: 'xdv', v: 'cfb', b: 'vgn', n: 'bhm', m: 'njk' }
function oneMistake(w) {
  const out = new Set()
  for (let i = 0; i < w.length; i++) {
    out.add(w.slice(0, i) + w.slice(i + 1)) // missing letter
    out.add(w.slice(0, i) + w[i] + w.slice(i)) // doubled letter
    if (i + 1 < w.length) out.add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)) // swapped
    for (const k of KEYS[w[i]] ?? '') out.add(w.slice(0, i) + k + w.slice(i + 1)) // neighbouring key
  }
  out.delete(w)
  return [...out]
}
let seed = 20261231 // fixed, so that every run tests the same queries
function random(n) {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return (seed >>> 12) % n
}
const pick = (list) => list[random(list.length)]
const twoMistakes = (w) => {
  let t = w
  while (t === w) t = pick(oneMistake(pick(oneMistake(w))))
  return t
}

// Written by hand, by ear, without looking at what the search returns.
const BY_EAR = {
  kaveriya: ['kaveria', 'caveriya', 'kavereya', 'kaweriya', 'kaaveriya'],
  vasundhra: ['vasundara', 'vasundra', 'wasundhra', 'vasundhara', 'basundhra'],
  zephyrus: ['zefyrus', 'zephirus', 'zefirus', 'zephyris', 'sephyrus'],
  yashodeep: ['yashodip', 'yasodeep', 'yashodeip', 'jashodeep', 'yashudeep'],
  nilgirica: ['nilgirika', 'neelgirica', 'nilgirca', 'neelgirika', 'nilagirica'],
  sahyadriya: ['sahyadria', 'sahadriya', 'sayadriya', 'sahyadrya', 'shyadriya'],
  parvatiya: ['parwatiya', 'parvatia', 'parvathiya', 'parbatiya', 'parvateeya'],
  chandika: ['chandica', 'chandikha', 'chandeeka', 'candika', 'chandhika'],
  manthan: ['mantan', 'manthen', 'mannthan', 'manthun', 'manhtan'],
  bluepeak: ['blupeak', 'bluepeek', 'bluepick', 'bloopeak', 'blue peek'],
  harbourly: ['harborly', 'harbourley', 'harberly', 'harbourli', 'harburly'],
  westbrooke: ['westbrook', 'westbruk', 'westbrok', 'vestbrooke', 'west brook'],
  orchidale: ['orkidale', 'orchidal', 'orchidail', 'orchydale', 'orchiddale'],
  falconry: ['falconri', 'falkonry', 'phalconry', 'falconary', 'falcunry'],
  quillon: ['quilon', 'kwillon', 'quillion', 'quilan', 'qillon'],
  everline: ['evarline', 'everlyn', 'evreline', 'everlain', 'ever line'],
  girnar: ['girnaar', 'girner', 'geernar', 'girnaer', 'gernar'],
  tarangini: ['taranghini', 'tarangni', 'tharangini', 'tarangeeni', 'taranjini'],
}
// Names and words that are not in the CSV, so the right answer is an empty list.
const ABSENT = `reliance tata infosys wipro mahindra birla adani godrej bajaj hindustan maruti suzuki hero
honda ashok leyland larsen toubro cipla lupin biocon dabur marico britannia nestle amul parle haldiram
patanjali emami titan tanishq zomato swiggy flipkart paytm ola uber google microsoft amazon facebook
netflix oracle samsung sony canon toyota hyundai volvo siemens bosch philips unilever cadbury pepsi
finance hotels insurance motors cement airlines pharma jewellers furniture solar shipping media realty
mining sugar paper plastics rubber leather toys books garments bakery dairy fisheries tea coffee spices
banking capital holdings ventures partners consultancy advisory education academy hospital clinic
ganga yamuna narmada godavari krishna brahmaputra himalaya vindhya aravalli shivalik satpura malabar
lakshmi saraswati durga parvati ganesh shiva vishnu hanuman surya chandra indra agni vayu varun
sunrise moonlight starlight evergreen silverline goldstone diamond pearl ruby emerald sapphire crystal
eagle hawk tiger lion elephant peacock lotus jasmine rose marigold banyan neem tulsi sandal
mumbai pune chennai kolkata bangalore hyderabad jaipur lucknow bhopal indore nagpur surat kochi
sharma verma gupta agarwal mehta shah patel reddy nair menon iyer singh kapoor khanna malhotra
apple orange mango banana bridge river mountain forest garden window mirror pencil school market`
  .split(/\s+/)

// ---------- Run ----------
const details = []
function measure(group, cases) {
  const t = { queries: 0, perfect: 0, expected: 0, returned: 0, wrong: 0, missed: 0, wrongQueries: 0, missedQueries: 0, silent: 0, emptyHanded: 0, topRight: 0 }
  for (const { typed, meant } of cases) {
    const right = meant ? related(meant) : new Set()
    const answer = search(typed)
    const got = new Set(answer.results.map((r) => r.company.cin))
    const wrong = [...got].filter((c) => !right.has(c))
    const missed = [...right].filter((c) => !got.has(c))
    const told = answer.corrections.length + answer.ignored.length > 0 || answer.partial === true
    t.queries++
    t.expected += right.size
    t.returned += got.size
    t.wrong += wrong.length
    t.missed += missed.length
    if (wrong.length) t.wrongQueries++
    if (missed.length) t.missedQueries++
    if (right.size && !got.size) t.emptyHanded++
    if (wrong.length && !told) t.silent++
    if (right.has(answer.results[0]?.company.cin)) t.topRight++
    if (!wrong.length && !missed.length) t.perfect++
    else
      details.push([group, typed, meant?.join(' ') ?? '(not in the CSV)', right.size, got.size, wrong.length, missed.length,
        answer.corrections.map((c) => `${c.typed}>${c.meant.join('/')}`).join(' '), answer.ignored.join(' '), told ? 'yes' : 'no'])
  }
  return { group, ...t }
}
const inPair = (make) => pairs.flatMap(([a, b]) => [
  ...make(a).map((t) => ({ typed: `${t} ${b}`, meant: [a, b] })),
  ...make(b).map((t) => ({ typed: `${a} ${t}`, meant: [a, b] })),
])
const old1290 = currentPairs.flatMap(([a, b]) => [
  `${a.slice(0, 3)}${a.slice(4)} ${b}`, `${a.slice(0, 2)}${a[3]}${a[2]}${a.slice(4)} ${b}`,
  `${a} ${b.slice(0, 2)}${b.slice(3)}`, `${a.slice(0, -2)}e${a.slice(-1)} ${b}`, `${a.replace(/[aeiou]/, '')} ${b}`,
].filter((typed) => typed !== `${a} ${b}`).map((typed) => ({ typed, meant: [a, b] })))
const missingBrands = Object.keys(BY_EAR).filter((w) => !vocabulary.includes(w))
if (missingBrands.length) console.log('Hand-written list has words not in the CSV:', missingBrands)

const list = (cases, part = 0, parts = 1) => cases.filter((_, i) => i % parts === part)
const groups = {
  'Correct two-word names': () => pairs.map((p) => ({ typed: p.join(' '), meant: p })),
  'The earlier 1,290 misspellings': () => old1290,
  'Two-word name, every single mistake': () => inPair(oneMistake),
  'Two-word name, two mistakes in one word': () => inPair((w) => [1, 2, 3, 4].map(() => twoMistakes(w))),
  'Two-word name, one mistake in each word': () => pairs.flatMap(([a, b]) => [1, 2, 3, 4, 5, 6, 7, 8].map(() => ({ typed: `${pick(oneMistake(a))} ${pick(oneMistake(b))}`, meant: [a, b] }))),
  'One word alone, every single mistake': () => vocabulary.flatMap((w) => oneMistake(w).map((typed) => ({ typed, meant: [w] }))),
  'Hand-written misspellings, by ear': () => Object.entries(BY_EAR).filter(([w]) => vocabulary.includes(w)).flatMap(([w, l]) => l.map((typed) => ({ typed, meant: [w] }))),
  'Names not in the CSV': () => ABSENT.map((typed) => ({ typed })),
  'Real words, but no company has both': () => missingPairs.map((p) => ({ typed: p.join(' ') })),
}

if (!isMainThread) {
  const { group, part, parts } = workerData
  parentPort.postMessage({ totals: measure(group, list(groups[group](), part, parts)), details })
} else {
  // The largest group is divided over several workers so that the whole check stays quick.
  const jobs = Object.keys(groups).flatMap((group) => {
    const parts = group.includes('every single mistake') && group.startsWith('Two') ? 5 : 1
    return Array.from({ length: parts }, (_, part) => ({ group, part, parts }))
  })
  const run = (job) => new Promise((done, fail) => {
    new Worker(new URL(import.meta.url), { workerData: job }).on('message', done).on('error', fail)
  })
  const answers = []
  const next = async () => { while (jobs.length) answers.push(await run(jobs.shift())) }
  await Promise.all([next(), next(), next(), next()])

  const table = Object.keys(groups).map((group) => answers.filter((a) => a.totals.group === group).map((a) => a.totals)
    .reduce((sum, t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, k === 'group' ? v : v + sum[k]]))))
  console.table(Object.fromEntries(table.map(({ group, ...t }) => [group, t])))
  const quote = (v) => (/[",]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v)
  const head = ['group', 'typed', 'meant', 'expected', 'returned', 'wrong', 'missed', 'corrected_to', 'ignored', 'user_told']
  const name = process.argv[2] ?? 'after'
  const lines = answers.flatMap((a) => a.details).sort((a, b) => (a.join() < b.join() ? -1 : 1))
  writeFileSync(`test-evidence/fuzzy-imperfect-${name}.csv`, [head, ...lines].map((r) => r.map(quote).join(',')).join('\n') + '\n')
  writeFileSync(`test-evidence/fuzzy-summary-${name}.json`, JSON.stringify(table, null, 2) + '\n')
}