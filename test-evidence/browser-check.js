// Checks the running website in a real browser, by typing and clicking in the page itself.
// It imports nothing from the app. Expected answers come from its own reading of the CSV.
//
// Start both servers (npm run dev, npm run build + npm run preview), open the site, and run in the console:
//   const check = await import('http://localhost:5173/test-evidence/browser-check.js')
//   await check.data()   // also: names(), typos(), numbers(), filters(), buttons(), layout(), extras(), contrast()

const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]

// Checks again as soon as the page has had a turn, so nothing is missed between two looks.
const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0) })
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
async function until(test, ms = 2000) {
  // At least 100 tries as well: if the browser pauses the whole tab, that time says nothing about the page.
  const end = performance.now() + ms
  for (let tries = 0; tries < 100 || performance.now() < end; tries++) {
    try { if (await test()) return true } catch { /* not there yet */ }
    await tick()
  }
  return false
}

// ---------- The CSV ----------
const splitName = (name) => name.toLowerCase().replace(/[().]/g, ' ').split(/\s+/).filter(Boolean)
  .map((w) => ({ pvt: 'private', ltd: 'limited' })[w] ?? w)
let rows
async function load() {
  const url = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /companies.*\.csv(?!.*(url|import))/.test(n)) ?? '/companies.csv'
  const [head, ...lines] = (await (await fetch(url)).text()).replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  const keys = head.split(',')
  rows = lines.map((line) => { const v = line.split(','); return Object.fromEntries(keys.map((k, i) => [k, v[i]])) })
  rows.forEach((r) => { r.names = [splitName(r.name), splitName(r.old_name)] })
}
const ids = (list) => list.map((r) => r.company_number)
const same = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join()
const withWords = (meant) => ids(rows.filter((r) => r.names.some((n) => meant.every((w) => n.includes(w)))))
// Words may be unfinished, and a word may also be (the start of) a state.
const startingWith = (typed) => { const q = splitName(typed); return ids(rows.filter((r) => r.names.some((n) => n.length && q.every((w) => [...n, ...splitName(r.state)].some((x) => x.startsWith(w)))))) }
const LEGAL = ['private', 'limited', 'india']
const firstTwo = (which) => [...new Set(rows.map((r) => r.names[which].slice(0, 2).join(' ')).filter(Boolean))].map((p) => p.split(' '))

// ---------- The page ----------
const count = () => parseInt($('section[aria-label=Companies] h2').textContent.replace(/,/g, ''))
const cards = () => $$('article')
const cins = () => $$('article dl .font-mono').map((e) => e.textContent)
const notices = () => $$('section[aria-label=Companies] .bg-brand-soft p').map((p) => p.textContent).join(' ')
const button = (text, root = document) => $$('button', root).find((b) => b.textContent.trim().startsWith(text))
const showMore = () => $$('button').find((b) => /^Show \d+ more$/.test(b.textContent.trim()))
function put(value) {
  const input = $('#company-search')
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}
/** Empties the list first, so an answer left over from the previous search can never pass. */
async function type(value) {
  put('zzzzzzzzzz')
  if (!(await until(() => count() === 0 && !cards().length))) throw new Error('list was not emptied before: ' + value)
  put(value)
}
async function everyCin() {
  while (showMore()) { const n = cards().length; showMore().click(); await until(() => cards().length > n) }
  return cins()
}
const shows = (expected) => until(async () => count() === expected.length && same(await everyCin(), expected))
const close = async () => { $('dialog [aria-label=Close]').click(); return until(() => !$('dialog')) }

function recorder() {
  const result = { build: location.port === '5173' ? 'development' : 'production', passed: {}, failed: {} }
  const check = (name, ok, info) => {
    result.passed[name] ??= 0
    if (ok) result.passed[name]++
    else (result.failed[name] ??= []).push(info)
  }
  const finish = () => result
  return { check, finish }
}
const suite = (run) => async (part = 0, parts = 1) => {
  const { check, finish } = recorder()
  await load()
  const start = performance.now()
  await run(check, part, parts)
  return { ...finish(), seconds: Math.round((performance.now() - start) / 1000) }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']
const date = (iso) => { const [y, m, d] = iso.split('-'); return `${+d} ${MONTHS[m - 1]} ${y}` }
const digits = (text) => text.replace(/[^0-9.]/g, '')

/**
 * All 600 are listed; each is found by its number; card and details equal the CSV.
 * Slowed down, because browsers block a page that changes its address over 200 times in 10 seconds.
 * data(0, 4) to data(3, 4) divide the work over four tabs.
 */
export const data = suite(async (check, part, parts) => {
  put('')
  check('all 600 companies listed, none twice', rows.length === 600 && (await shows(ids(rows))), count())
  for (const r of rows.filter((_, i) => i % parts === part)) {
    await pause(200)
    await type(r.company_number)
    check('CIN finds exactly its company', await shows([r.company_number]), r.company_number)
    const card = $('article')
    const f = $$('dd', card).map((e) => e.textContent)
    const former = $$('p', card).some((p) => p.textContent === `Formerly ${r.old_name}`)
    check('card equals CSV', $('h3', card).textContent === r.name && f[0] === r.company_number && f[1] === r.state && f[2] === date(r.incorporated)
      && digits(f[3]) === String(+r.paid_up_capital_inr) && card.textContent.includes(r.status) && (r.old_name ? former : !card.textContent.includes('Formerly')), [r.company_number, f])
    $('h3 button', card).click()
    await until(() => $('dialog h3'))
    const d = $('dialog')
    const values = $$('dd', d).map((e) => e.textContent)
    check('details equal CSV', $('h3', d).textContent === r.name && values[0].includes(r.company_number) && values[1] === (r.old_name || 'None on record')
      && values[2] === r.state && values[3] === date(r.incorporated) && values[4].startsWith(f[3]) && d.textContent.includes(r.status), [r.company_number, values])
    await close()
    await until(() => !location.search.includes('company='))
  }
})

/** Exact, former and partial names. Whole lists are compared, not only their length. */
export const names = suite(async (check) => {
  for (const name of new Set(rows.map((r) => r.name))) {
    const key = splitName(name).join(' ')
    const exact = ids(rows.filter((r) => r.names[0].join(' ') === key))
    await type(name)
    check('exact name: all companies with it come first', await until(() => same(cins().slice(0, exact.length), exact)), name)
  }
  for (const r of rows.filter((x) => x.old_name)) {
    await type(r.old_name)
    check('former name: company shown and explained', await until(async () => {
      await everyCin()
      const card = cards().find((c) => c.textContent.includes(r.company_number))
      return card.textContent.includes('Formerly ' + r.old_name) && notices().includes('former name')
    }), r.old_name)
  }
  const vocabulary = [...new Set(rows.flatMap((r) => r.names.flat()))].filter((w) => !LEGAL.includes(w))
  for (const part of new Set(vocabulary.flatMap((w) => [3, 4, 5, w.length - 1].map((n) => w.slice(0, n))))) {
    await type(part)
    check('partial word: exact list', await shows(startingWith(part)), [part, count()])
  }
  for (const p of firstTwo(0)) {
    const part = p.join(' ').slice(0, -2)
    await type(part)
    check('partial two-word name: exact list', await shows(startingWith(part)), [part, count()])
  }
})

/** Misspellings: exactly the right companies, and the page says that it corrected. */
export const typos = suite(async (check) => {
  const pairs = firstTwo(0)
  for (const [a, b] of pairs) {
    const typed = [
      `${a.slice(0, 3)}${a.slice(4)} ${b}`, `${a.slice(0, 2)}${a[3]}${a[2]}${a.slice(4)} ${b}`, `${a} ${b.slice(0, 2)}${b.slice(3)}`,
      `${a.slice(0, -2)}e${a.slice(-1)} ${b}`, `${a.replace(/[aeiou]/, '')} ${b}`,
    ]
    for (const query of typed.filter((q) => q !== `${a} ${b}`)) {
      await type(query)
      const right = await shows(withWords([a, b]))
      check('misspelling: exact list', right, [query, count(), withWords([a, b]).length])
      check('misspelling: user is told', notices().includes('No exact match') || `${a} ${b}`.includes(query), query)
    }
  }
  const known = new Set([...pairs, ...firstTwo(1)].map((p) => p.join(' ')))
  for (const a of new Set(pairs.map((p) => p[0]))) for (const b of new Set(pairs.map((p) => p[1]))) {
    if (known.has(`${a} ${b}`)) continue
    await type(`${a} ${b}`)
    check('words that no company has together: user is told', await until(() => notices().includes('No company has all of these words')), `${a} ${b}`)
  }
  for (const word of ['tata', 'infosys', 'reliance', 'wipro', 'godrej', 'hotels', 'finance', 'insurance', 'cement', 'pharma']) {
    await type('kaveriya'); await until(() => count() > 0); put(word)
    check('name that is not in the CSV: nothing shown', await until(() => count() === 0 && document.body.textContent.includes(`No company found for “${word}”`)), word)
  }
})

/** Registration numbers typed in other ways, and sorting. */
export const numbers = suite(async (check) => {
  const ways = {
    'last 6 digits': (c) => c.slice(-6),
    'lower case': (c) => c.toLowerCase(),
    'spaces and "CIN:"': (c) => `CIN: ${c.slice(0, 6)} ${c.slice(6, 8)} ${c.slice(8, 12)} ${c.slice(12, 15)} ${c.slice(15)}`,
    'letter O for zero': (c) => c.replace(/0/g, 'O'),
    'one wrong digit': (c) => c.slice(0, 16) + ((+c[16] + 5) % 10) + c.slice(17),
  }
  for (const [name, change] of Object.entries(ways)) for (const [i, r] of rows.entries()) {
    if (i % 5 !== Object.keys(ways).indexOf(name)) continue
    const typed = change(r.company_number)
    await type(typed)
    const ok = name === 'last 6 digits' ? await shows(ids(rows.filter((x) => x.company_number.includes(typed))))
      : name === 'one wrong digit' ? await until(() => cins().includes(r.company_number) && notices().includes('No exact match'))
      : await shows([r.company_number])
    check('CIN with ' + name, ok, typed)
  }
  await type('foods')
  await shows(startingWith('foods'))
  const orders = {
    name: (a, b) => a.name.localeCompare(b.name), newest: (a, b) => b.incorporated.localeCompare(a.incorporated),
    oldest: (a, b) => a.incorporated.localeCompare(b.incorporated), capital: (a, b) => b.paid_up_capital_inr - a.paid_up_capital_inr,
  }
  for (const [value, order] of Object.entries(orders)) {
    const select = $('select')
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
    check('sorting', await until(async () => {
      const list = (await everyCin()).map((c) => rows.find((r) => r.company_number === c))
      return list.length === startingWith('foods').length && list.every((r, i) => !i || order(list[i - 1], r) <= 0)
    }), value)
  }
})

/** Every state x status combination, alone and with four searches. */
export const filters = suite(async (check) => {
  const states = [null, ...new Set(rows.map((r) => r.state))]
  const statuses = [null, ...new Set(rows.map((r) => r.status))]
  const box = (name) => $$('aside label').find((l) => l.children[1].textContent === name)
  const byId = new Map(rows.map((r) => [r.company_number, r]))
  for (const [typed, meant] of [['', ''], ['kaveriya', 'kaveriya'], ['foods', 'foods'], ['private limited', 'private limited'], ['vasundra', 'vasundhra']]) {
    if (typed) await type(typed); else put('')
    const base = startingWith(meant || ' ').map((c) => byId.get(c))
    await until(() => count() === base.length)
    for (const state of states) {
      if (state) box(state).click()
      for (const status of statuses) {
        if (status) box(status).click()
        const right = ids(base.filter((r) => (!state || r.state === state) && (!status || r.status === status)))
        const ticked = await until(() => same($$('aside input:checked').map((i) => i.closest('label').children[1].textContent), [state, status].filter(Boolean)))
        check('filter combination: exact list', ticked && (await shows(right)), [typed, state, status, count(), right.length])
        const number = (name) => +box(name).lastElementChild.textContent
        check('numbers beside the filters', states.every((s) => !s || number(s) === base.filter((r) => r.state === s && (!status || r.status === status)).length)
          && statuses.every((s) => !s || number(s) === base.filter((r) => r.status === s && (!state || r.state === state)).length), [typed, state, status])
        if (!right.length) check('empty combination is explained', $('section[aria-label=Companies]').textContent.includes('No matches with these filters'), [typed, state, status])
        if (status) box(status).click()
      }
      if (state) box(state).click()
    }
  }
})

/** Every button, the history and focus. Needs a desktop-width window. */
export const buttons = suite(async (check) => {
  const open = () => $('dialog h3')?.textContent
  put(''); await until(() => count() === 600)
  for (const label of ['Misspelled', 'Former name', 'Registration', 'Name and state']) {
    button(label).click()
    check('example searches', await until(() => $('#company-search').value && count() > 0 && count() < 600), label)
    $('[aria-label="Clear search"]').click()
    check('clear button', await until(() => count() === 600 && $('#company-search').value === '' && document.activeElement.id === 'company-search'), label)
  }
  const n = cards().length
  showMore().click()
  check('show more', await until(() => cards().length === n + 20), cards().length)

  await type('Kaveriya Foods'); await until(() => count() === 3)
  await pause(400)
  const first = $('article h3 button')
  first.focus(); first.click()
  check('card opens details', await until(() => open() === first.textContent && location.search.includes('company=')), open())
  const copied = []
  const clipboard = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => copied.push(t) } })
  button('Copy CIN', $('dialog')).click()
  check('copy CIN', await until(() => copied[0] === cins()[0] && button('Copied', $('dialog'))), copied)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, ...clipboard })
  const before = location.search
  $('dialog li button').click()
  check('look-alike opens', await until(() => location.search !== before && open()), location.search)
  await close()
  check('close returns to the search and focus', await until(() => !location.search.includes('company=') && document.activeElement === first), location.search)
  history.forward()
  check('forward opens it again', await until(() => open() && location.search.includes('company=')), location.search)
  history.back()
  check('back closes it', await until(() => !open() && !location.search.includes('company=')), location.search)
  first.click(); await until(open)
  $('dialog [aria-label=Close]').click(); put('chandika') // typed before the browser has finished going back
  await pause(600)
  check('typing right after closing is kept', $('#company-search').value === 'chandika' && location.search === '?q=chandika', location.search)
  await type('Kaveriya Foods'); await until(() => count() === 3); await pause(400)
  $('article h3 button').click(); await until(open)
  $('dialog').click()
  check('click on dark background closes', await until(() => !open()), open())
  await until(() => !location.search.includes('company='))

  $$('aside label')[0].click(); $$('aside label')[5].click()
  await until(() => $$('[aria-label^="Remove filter"]').length === 2)
  $('[aria-label^="Remove filter"]').click()
  check('filter tag removes its filter', await until(() => $$('aside input:checked').length === 1), 0)
  button('Clear filters').click()
  check('clear filters', await until(() => $$('aside input:checked').length === 0 && count() === 3), count())
})

/** Looks for sideways scroll, text outside the screen, cut-off text and overlapping text. */
export const layout = suite(async (check) => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden' }
  async function look(name) {
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0)))
    const width = document.documentElement.clientWidth
    const text = $$('*', $('dialog[open]') ?? document.body).filter((e) => !e.closest('svg, .sr-only') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && seen(e))
    const boxes = text.map((e) => { const g = document.createRange(); g.selectNodeContents(e); return [e, [...g.getClientRects()].filter((r) => r.width > 1)] })
    const short = (e) => e.textContent.slice(0, 30)
    const overlaps = []
    boxes.forEach(([a, ra], i) => boxes.slice(i + 1, i + 40).forEach(([b, rb]) => {
      if (!a.contains(b) && !b.contains(a) && ra.some((p) => rb.some((q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 4))) overlaps.push(`${short(a)} / ${short(b)}`)
    }))
    const label = `${innerWidth}px, ${name}`
    check('no sideways scroll', document.documentElement.scrollWidth <= width, label)
    check('no text off the screen', !text.some((e) => { const r = e.getBoundingClientRect(); return r.right > width + 1 || r.left < -1 }), label)
    check('no cut-off text', !text.some((e) => e.scrollWidth > e.clientWidth + 1 && !['inline'].includes(getComputedStyle(e).display) && getComputedStyle(e).overflow !== 'visible'), label)
    check('no overlapping text', !overlaps.length, [label, overlaps.slice(0, 3)])
  }
  const style = document.head.appendChild(document.createElement('style'))
  style.textContent = '.offscreen-skip { content-visibility: visible !important }' // browsers give no true position for cards they have not drawn yet
  put(''); await until(() => count() === 600); await everyCin()
  await look(`${cards().length} cards`)
  for (const query of ['Everline Foods Pvt Ltd', 'kaveriya pharma', 'falconry foods', 'zzzzqqq', '???', 'x'.repeat(100), 'x'.repeat(101)]) {
    await type(query); await until(() => count() > 0 || /^(zz|\?|x)/.test(query))
    await look(query.slice(0, 20))
  }
  put(''); await pause(50); $('#company-search').form.requestSubmit(); await until(() => $('#search-hint')); await look('blank')
  await type('westbrooke'); await until(() => count() > 0)
  $('article h3 button').click(); await until(() => $('dialog h3'))
  await look('details'); await close(); await until(() => !location.search.includes('company='))
  const filterButton = $$('button').find((b) => b.textContent.trim().startsWith('Filters') && seen(b))
  if (filterButton) { filterButton.click(); await until(() => $('dialog')); await look('filter panel'); await close() }
  style.remove()
})

/** Theme, sticky search bar, messages for unusable searches, and the button back to the top. */
export const extras = suite(async (check) => {
  const root = document.documentElement
  const toggle = $('[role=switch]')
  const input = $('#company-search')
  const label = innerWidth + 'px'
  const bar = input.closest('.sticky')
  const top = () => $('[aria-label="Back to top"]')
  const visible = (e) => getComputedStyle(e).visibility === 'visible'
  const enter = () => input.form.requestSubmit()
  const shownMessage = () => $('main [role=alert]')?.textContent ?? ''
  const go = async (y) => { scrollTo({ top: y, behavior: 'instant' }); await pause(350) }
  put(''); await until(() => count() === 600); await go(0)

  // Theme
  for (let i = 0; i < 2; i++) {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    toggle.click()
    check('theme: page, switch, saved choice and browser bar agree', await until(() => root.dataset.theme === next && toggle.ariaChecked === String(next === 'dark')
      && localStorage.theme === next && $('meta[name=theme-color]').content === getComputedStyle(root).getPropertyValue('--color-surface').trim()), next)
    const states = new Set()
    for (const end = performance.now() + 700; performance.now() < end;) { states.add(getComputedStyle($('.theme-disc')).transform); await tick() }
    check('theme: sun and moon change gradually', states.size > 5, states.size)
    check('theme: ends as the right drawing', (getComputedStyle($('.theme-rays')).opacity === '0') === (next === 'dark'), next)
  }
  const before = root.dataset.theme
  for (let i = 0; i < 6; i++) toggle.click()
  await pause(900)
  check('theme: six quick clicks end where they started', root.dataset.theme === before && toggle.ariaChecked === String(before === 'dark'), root.dataset.theme)

  // Sticky bar
  check('sticky: no line or shadow at the top', getComputedStyle(bar).boxShadow.replace(/none|rgba\(0, 0, 0, 0\)|[0-9]+px|,|\s/g, '') === '', getComputedStyle(bar).boxShadow)
  await go(3 * innerHeight > root.scrollHeight ? root.scrollHeight : 1.5 * innerHeight)
  const box = input.getBoundingClientRect()
  check('sticky: search bar stays on the screen', bar.getBoundingClientRect().top === 0 && document.elementFromPoint(box.left + box.width / 2, box.top + 20) === input, [label, bar.getBoundingClientRect().top])
  put('kaveriya foods'); await until(() => count() === 3); await pause(200)
  const first = $('section[aria-label=Companies] h2').getBoundingClientRect()
  check('sticky: a new search shows its first result', first.top >= bar.getBoundingClientRect().bottom && first.bottom < innerHeight, [label, first.top])
  put(''); await until(() => count() === 600)

  // Back to top
  await go(0)
  check('top button: hidden at the top', !visible(top()), label)
  await go(innerHeight * 0.5)
  check('top button: hidden after half a screen', !visible(top()), label)
  await go(innerHeight * 1.5)
  const b = top().getBoundingClientRect()
  check('top button: shown, inside the screen, large enough', visible(top()) && b.right <= root.clientWidth && b.bottom <= innerHeight && b.width >= 44 && b.height >= 44, [label, b.right])
  top().click()
  check('top button: returns to the top and hides', await until(() => scrollY === 0 && !visible(top()), 4000), scrollY)
  await everyCin()
  while (Math.ceil(scrollY + innerHeight) < root.scrollHeight) await go(root.scrollHeight) // the page grows as cards are drawn
  const last = cards().at(-1).getBoundingClientRect()
  check('top button: does not cover the last company', last.bottom <= top().getBoundingClientRect().top, [label, last.bottom])
  await go(0)

  // Messages
  for (const blank of ['', '    ']) {
    put(blank); await pause(50); enter()
    check('blank: explained, list stays', await until(() => $('#search-hint') && input.getAttribute('aria-invalid') === 'true' && count() === 600), blank)
    put('k'); check('blank: message leaves when typing', await until(() => !$('#search-hint') && !input.hasAttribute('aria-invalid')), blank)
  }
  for (const [typed, message] of [['kaveriya '.repeat(12), 'too long'], ['x'.repeat(300), 'too long'], ['!!! @@ ??', 'no letters or numbers'], ['कावेरिया', 'English letters']]) {
    await type(typed)
    check('unusable search: explained', await until(() => shownMessage().includes(message) && count() === 0 && input.getAttribute('aria-invalid') === 'true'), typed.slice(0, 20))
    button('Clear search', $('main')).click()
    check('unusable search: button clears it', await until(() => count() === 600 && input.value === ''), typed.slice(0, 20))
  }
  await type('x'.repeat(100))
  check('100 characters are still searched', await until(() => count() === 0 && $('main').textContent.includes('No company found for')), count())
  put(''); await until(() => count() === 600); await pause(400)
})

/** Every text against the colour behind it, in both themes. WCAG AA asks for 4.5:1 (3:1 when large). */
export const contrast = suite(async (check) => {
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const mix = (colours) => { pen.clearRect(0, 0, 1, 1); for (const c of colours) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1) } return [...pen.getImageData(0, 0, 1, 1).data] }
  const light = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  async function look(screen) {
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0))); await pause(50)
    const open = $('dialog[open]')
    for (const e of $$('*', open ?? document.body)) {
      if (e.closest('svg, script, .sr-only, option') || (!open && e.closest('dialog')) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
      const style = getComputedStyle(e)
      if (style.visibility !== 'visible' || !e.getClientRects().length) continue
      const behind = []
      for (let p = e; p; p = p.parentElement) behind.unshift(getComputedStyle(p).backgroundColor)
      const value = ratio(mix([...behind, style.color]), mix(behind))
      const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && +style.fontWeight >= 700)
      check('text contrast, ' + document.documentElement.dataset.theme, value >= (large ? 3 : 4.5), [screen, e.textContent.slice(0, 30), value.toFixed(2)])
    }
  }
  for (let i = 0; i < 2; i++) {
    $('[role=switch]').click(); await pause(700)
    put(''); await until(() => count() === 600); await everyCin(); await look('all companies')
    $('#company-search').form.requestSubmit(); await until(() => $('#search-hint')); await look('blank')
    for (const query of ['vasundra foods', 'Everline Foods Pvt Ltd', 'zzzzqqq', '???']) { await type(query); await pause(100); await look(query) }
    await type('westbrooke'); await until(() => count() > 0)
    if (innerWidth >= 1024) { $$('aside label')[0].click(); await until(() => $('[aria-label^="Remove filter"]')); await look('filter tag'); $$('aside label')[0].click() }
    $('article h3 button').click(); await until(() => $('dialog h3')); await look('details'); await close(); await until(() => !location.search.includes('company='))
  }
  put('')
})

/**
 * Times real key presses until the matching RESULTS are on the screen.
 * Call it, type in the search box with a real keyboard, then read window.keyTimes.
 */
export function timeKeys() {
  const list = $('section[aria-label=Companies]')
  window.keyTimes = []
  let waiting = null
  addEventListener('input', (e) => {
    waiting = { typed: e.target.value, start: e.timeStamp }
    // What the earlier test measured: the next frame, whatever it shows.
    const mine = waiting
    requestAnimationFrame(async () => { await tick(); mine.nextFrame = performance.now() - mine.start; mine.resultsReadyByThen = mine.committed !== undefined })
  }, true)
  // The list and its heading change only when the new results have been rendered.
  new MutationObserver(() => {
    if (!waiting || waiting.committed !== undefined) return
    const mine = waiting
    mine.committed = performance.now() - mine.start
    requestAnimationFrame(async () => { await tick(); mine.painted = performance.now() - mine.start; mine.count = count(); const shown = list.textContent; await pause(150); mine.final = waiting !== mine || shown === list.textContent; window.keyTimes.push(mine) })
  }).observe(list, { childList: true, subtree: true, characterData: true })
}
