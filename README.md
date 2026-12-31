# Filesure

Search 600 Indian companies by current name, former name or registration number (CIN), even with
spelling mistakes. Built for CAs, lawyers and business owners.

```
npm install
npm run dev      # http://localhost:5173
npm test         # search, filter and formatting tests, run against the real CSV
npm run build    # production files in dist/
```

Built with React, Vite, Tailwind CSS, Papa Parse (reads the CSV) and Lucide (icons).

## What the data looks like

I profiled `companies.csv` before designing anything. The findings shaped the product:

| Finding | What it led to |
| --- | --- |
| 600 rows share only 424 different names. 28 name-and-state pairs repeat too. | CIN, state, date and capital are on every card, with a warning when a name is shared. |
| 90 companies have a former name. 53 of those are now *another* company's current name. | Results say whether they matched on the current or the former name. |
| The same thing is written in several ways: `Pvt Ltd` / `Private Limited`, `India` / `(India)`. | Both the data and the query are normalised before comparing. |
| All the names together use only about 50 different words. | Spelling is checked against those words, not against 600 names. |
| CINs are unique, and their state and year always agree with the other columns. | The CIN is used as the ID, also in links. |

The CSV is never edited or converted. The app loads the original file, and the only change made in
memory is reading capital as a number so that it can be sorted. The column `paid_up_capital_inr` is
shown as "Paid-up capital".

## How it is organised

```
companies.csv              the original data, the single source
src/
  data/parseCompanies.js   CSV text -> company objects
  search/
    text.js                normalising, sound-alike key, edit distance
    matchWord.js           one typed word -> the dataset words it could mean
    searchEngine.js        whole query -> ranked companies
  lib/                     filters and sorting, look-alike names, formats, unusable searches
  hooks/                   loading the file, the search in the URL, light/dark, scroll position
  components/              everything visible
  App.jsx                  connects them: query -> search -> filter -> sort -> list
```

`search/` and `lib/` contain no React. They are plain functions, which is why they can be tested
without a browser.

## How the search works

Example: `kaveria fods pvt ltd`

1. **Is it a registration number?** If the text looks like a CIN or part of one, only CINs are
   searched. Spaces, a leading "CIN:", and the letter O typed for a zero are all fine. If a long
   number isn't found, numbers one or two characters away are suggested.
2. **Normalise.** Lower case, no punctuation, `pvt` becomes `private`:
   `kaveria`, `fods`, `private`, `limited`.
3. **Match each word against the dataset's vocabulary**, in this order:
   - the exact word, or the start of a word (`kaver`)
   - words joined or split wrongly (`blue peak`, `kaveriyatrading`)
   - only if none of those match: the closest word by **edit distance**. That is the number of
     missing, extra, wrong or swapped letters. It is also measured on a sound-alike version of the
     word, so `zefirus` finds Zephyrus. Longer words may contain more mistakes.
4. **Compare with every company.** All meaningful words must match, in any order. `Private`,
   `Limited` and `India` only affect ranking. A state or a year also counts, so
   `manthan logistics telangana` works.
5. **Rank.** The current and the former name are scored separately, and the better one counts:

   | Part | Points | Why |
   | --- | --- | --- |
   | How well the typed words match | up to 100 | Exact beats partial, partial beats corrected |
   | How much of the name was typed | up to 20 | "Manthan Steels" ranks above "Manthan Steels India" |
   | `India` / `Private` / `Limited` as typed | up to 8 | "X Limited" and "X Private Limited" are different companies |
   | Matched on the current name | 2 | Breaks a tie with a former name |

   Equal scores: active companies first, then by name, then newest.
6. **Fallback.** If no company has all the words (`kaveriya pharma`), the best partial matches are
   shown, and the page says which word was not found.

Results are usually on the screen about 14 ms after a key press (desktop computer), so they update on
every keystroke.

## Decisions and why

- **No backend.** The file is 60 KB. Searching in the browser is instant, and there is no server to
  run. With hundreds of thousands of companies I would move the search to a server (for example
  PostgreSQL with trigram search) and keep this interface.
- **My own search instead of a library such as Fuse.js.** A general library treats a name as one long
  string. It doesn't know that `Pvt` means `Private`, that `Limited` says little about which company
  it is, or that a former-name match needs explaining. The rules here are short and can be explained.
- **Corrections are always announced.** Showing the wrong company without saying so is a real risk in
  legal and financial work. For the same reason, a correctly spelled search never includes guesses.
- **Cards instead of a table.** A seven-column table doesn't fit a phone. Cards keep each field in the
  same place, so companies with the same name can still be compared by eye.
- **"Easily confused with".** Company details list look-alikes, including companies that *used to*
  have this name.
- **The search is stored in the URL.** A search or a company can be bookmarked or sent to a colleague,
  and Back closes an open company.
- **Counts next to filters** show how many results each option gives, so people don't click into empty
  lists.
- **No state library and no router.** There is one page, and React's own state is enough.
- **The browser's `<dialog>` element** for panels: keyboard focus and Escape work without a library.
- **Dark and light theme.** The first visit follows the device setting. After that the site remembers the
  choice. The theme is set before the page is drawn, so there is no white flash. Only the colour values
  change, so both themes share one layout.
- **The sun turns into the moon** instead of one icon replacing the other, and the page fades at the same
  time. People who turn off animations on their device get an instant switch.
- **The search bar sticks to the top, the rest of the header does not.** On a phone the whole header would
  cover too much of the list. A new search made further down the page jumps to its first result.
- **Unusable searches say what is wrong**: empty, over 100 characters, no letters or numbers, or not in
  English letters. "No companies found" would wrongly suggest that the company doesn't exist.
- **Back to top** appears after one screen of scrolling, so it is not in the way before it is useful.

## What testing changed

The first version worked, but trying it realistically showed problems that are now fixed:

| Problem | Fix |
| --- | --- |
| `kavri` found nothing while the word was still being typed | Compare with the beginnings of words too |
| `west` listed West Bengal companies above Westbrooke | A state match weighs less than a name match |
| `U63241UP2O23...` (letter O) found nothing | O and I are read as 0 and 1 in numbers |
| `999999` was treated as a name | Number-shaped searches get their own "not found" help |
| "X Limited" could rank below an active "X Private Limited" | Points for the same legal form |
| Manthan Steels India's page didn't mention the company formerly called Manthan Steels | Former names count as look-alikes |
| Closing a company lost the keyboard position | Focus returns to the card |
| Very fast filter clicks could be lost | React holds the state; the address bar only follows it |
| Opening a company was slow with all 600 cards loaded | The browser skips cards that are out of view |
| `ago` did not find Agro | Three-letter words are corrected too |
| `M/s Kaveriya Foods` matched far too much | "M/s" and "Messrs" are ignored |
| Back reopened a company that was already closed | Closing removes that step from the history |
| `vasundhra ago` also returned unrelated companies | A complete word is not joined to the next one to repair it |
| Partial matches were shown without saying so | The page says that no company has all the words |
| Text typed while a company was closing could be lost | Closing no longer overwrites newer typing |
| Very quick clicks on the theme switch could end on the wrong theme | Each click starts from the last choice, not from what is on the screen |
| Card text changed colour later than the page when switching theme | Only the card's border is animated |

The full results are in [TEST-REPORT.md](TEST-REPORT.md), and the scripts and raw results in
[test-evidence/](test-evidence/).

The tests also make every possible single-letter mistake (missing, wrong, doubled, swapped) in every
longer word of the current names, and check that the right word is still found.

## Known limits

- Words of one or two letters are not corrected; nearly anything would match.
- A typed word that is in the data, or starts a word in it, is never treated as a mistake. So `indra`
  finds Indrayani, not Infra.
- Two mistakes in one word can give a long list. The page says when it is guessing.
- Not yet tried on a real phone, in Safari or in Firefox.
- The "search is empty" message stays until something is typed, also while scrolling.
- Each company has at most one former name, because the file has one column for it.
- Needs a browser from 2024 or later (it uses `Map.groupBy`).
