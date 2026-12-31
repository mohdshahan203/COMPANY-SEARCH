# Final test report

31 December 2026. This replaces the earlier reports. It covers the version named Filesure, with dark mode,
the sticky search bar, the new messages and the back to top button.

**Result: the final build passes every check in the browser suite, in production and in development.**
No known bug has to be fixed before submission. The main gap is that the site has not been opened on
a real phone or in Safari or Firefox.

## New in this version

Tested in production and in development, at 320, 375, 768 and 1366 px wide:

| Feature | What was checked | Result |
| --- | --- | --- |
| Dark and light switch | The sun and moon change gradually. The choice is saved. Six quick clicks end on the right theme. It also works with the keyboard. | Pass |
| First visit | Without a saved choice, the site follows the device: dark or light | Pass (production only) |
| Readable text | Contrast of every text in both themes, on 375 and 1366 px. Minimum: WCAG AA | About 52,000 texts per build, all pass |
| Sticky search bar | Stays on the screen. A new search further down shows its first result | Pass |
| Back to top | Hidden at first, shown after one screen, returns to the top, does not cover the last company | Pass |
| Empty search | Explained under the search bar. The list stays | Pass |
| Unusable search | Too long (over 100 characters), only symbols, other script: each has its own message and a button to clear it | Pass |
| Loading failed | Message shown, and "Try again" loads the 600 companies (production only, failure simulated) | Pass |

**Existing features:** the search code, the CSV reading and the code that keeps the search in the address are
identical to the version before this change. The complete suite below ran again anyway.

### Problems found and fixed while testing the new features

| Problem | Fix |
| --- | --- |
| On a phone, the colour of the browser's own bar was one switch behind | It is set together with the theme |
| Very quick clicks on the switch could end on the wrong theme | Each click starts from the last choice |
| Text on the cards changed colour later than the page | Only the card's border is animated now |

In one production run, some checks of the switch, the sticky bar and the back to top button also failed. That
run was in a background tab, where the browser pauses animations and scroll detection. In a visible tab
they all passed.

## Corrections to the first report

1. **"1,290 of 1,290 misspellings" was wrong. It was 1,283.** The old test compared only the number of
   results and the first card. Seven searches also returned unrelated companies. That is fixed, and
   the test now compares the complete list of companies.
2. **"6 to 14 ms" did not reliably include showing the results.** See [Speed](#speed).

## Fuzzy search

A company counts as *related* if its current or former name contains all the words that were meant.
The test works this out from the CSV itself, not from the app's search code.

- **False positive:** an unrelated company is shown.
- **False negative:** a related company is not shown.

### How the 1,290 misspellings were made

Yes, they are based on the CSV. I took the first two words of every current company name: 260 different
pairs. A script damaged each pair in 5 fixed ways:

| Rule | `kaveriya foods` becomes |
| --- | --- |
| Remove the 4th letter of the first word | `kavriya foods` |
| Swap the 3rd and 4th letters of the first word | `kaevriya foods` |
| Remove the 3rd letter of the second word | `kaveriya fods` |
| Replace the second-last letter of the first word with "e" | `kaveriea foods` |
| Remove the first vowel of the first word | `kveriya foods` |

That gives 1,300, and 10 of them did not change the name, so 1,290 remain. **The names are real, but the
mistakes are made by a script. They are not mistakes collected from real users.** Because five fixed
rules are a narrow test, I added the larger groups below.

### Results

Measured before the new design was added. The search code has not changed since.

| Group | Searches | Exactly right | Companies returned | Unrelated | Missed |
| --- | --- | --- | --- | --- | --- |
| Correct names | 273 | 273 | 690 | 0 | 0 |
| **The 1,290 misspellings** | 1,290 | **1,290** | 3,354 | **0** | **0** |
| One mistake: a letter missing, doubled, swapped, or a neighbouring key | 26,066 | 26,042 | 67,173 | 1,360 (2.0%) | 0 |
| One mistake in each of the two words | 2,184 | 2,174 | 6,042 | 522 (8.6%) | 0 |
| Two mistakes in the same word | 2,184 | 1,948 | 12,324 | 6,804 (55%) | 0 |
| One word alone, one mistake | 1,788 | 1,787 | 65,233 | 31 | 49 |
| Written by hand, by ear (`caveriya`, `zefirus`) | 90 | 90 | 2,470 | 0 | 0 |
| Names that are not in the CSV | 189 | 180 | 455 | 455 | – |
| Real words that no company has together | 27 | – | 2,199 | see below | – |

Before this round, the 1,290 searches returned 166 unrelated companies, in 7 searches.

### Why unrelated companies appear

- **`<brand> indra`** (all 24 searches in the one-mistake group). `indra` was meant as "Infra", but it is
  also the start of the real name Indrayani, so it is not treated as a mistake.
- **Two mistakes in one word** (236 of 2,184 searches). The damaged word fits several real words, or
  none, so the list gets long. No related company was missed.
- **Names that are not in the CSV** (9 of 189). Six are close to a real word, for example `chandra` is
  read as Chandika, and the page says so. Three (`indra`, `lotus`, `parvati`) are the start of real
  names, which is correct behaviour.
- **Real words that no company has together** (27). There is no right answer, so the page shows
  companies that match some of the words. It used to do this without saying so. Now it does.

**The only false negatives:** `indra` typed alone. It shows the Indrayani companies and misses 49 Infra
companies.

In all these groups, 5 searches show unrelated companies without a notice: `indra`, `indrayani indra`,
`rangoliya indea`, `lotus` and `parvati`.

I did not make the matching stricter. That would remove some wrong guesses, but it would also stop
finding names that people really misspell.

## Complete suite on the final build

The suite ran again after the last change to the app. Production and development ran separately.

| Check | Production | Development |
| --- | --- | --- |
| CIN finds exactly its company; card and details equal the CSV | 600 of 600 | 600 of 600 |
| Exact name: every company with that name comes first | 424 | 424 |
| Former name: company shown and explained | 90 | 90 |
| Partial word / partial two-word name: exact list | 141 / 260 | 141 / 260 |
| Misspelling: exact list, and the user is told | 1,290 | 1,290 |
| No company has all the words: the user is told | 27 | 27 |
| Name not in the CSV: nothing shown (10 examples) | 10 | 10 |
| CIN variations (last 6 digits, lower case, spaces, letter O, wrong digit) | 600 | 600 |
| Filter combinations: exact list, and the numbers beside them | 275 | 275 |
| Empty filter combination is explained | 55 | 55 |
| Sorting | 4 | 4 |
| Layout at 320, 375, 430, 768, 1024, 1366 and 1920 px | All pass | All pass |
| Buttons, Back, Forward, closing, copying | All pass | All pass |
| Failed checks | **0** | **0** |

Also checked on the final production build with real key presses: `/`, typing in the sticky bar, Enter,
Escape, focus returning to the card, and the theme switch.

`npm test`: 54 of 54.

**Is it really the final build?** The browser loaded `index-CnX9pqZx.js`, which is the file in `dist/`.
Building again from the source gave identical files. `companies.csv` is unchanged, and the copy in the
build is identical to it.

**Console:** no errors in the complete runs. The only errors on the production build came from the
loading failure that I simulated on purpose.

## Speed

**Did the 14 ms include showing the results? Not reliably.** The old measurement stopped at the next
screen update. In 20 of 88 key presses the new results were not in the page yet.

Measured with 88 real key presses on the production build **before** the new design. It was not measured
again, so treat it as a guide for this version:

| From key press to | Typical (median) | 95% are within | Slowest |
| --- | --- | --- | --- |
| Results in the page | 7.8 ms | 13.4 ms | 26.9 ms |
| **Results drawn on the screen** | **14.4 ms** | **26.9 ms** | **56.4 ms** |

So the honest figure is **about 14 ms typically, and under 60 ms at worst**. With all 600 cards open, one
key press took 59 ms. All of this is on one desktop computer. A phone will be slower, and was not measured.

Switching the theme with all 600 cards open: the longest pause was 98 ms, once, and the rest was smooth.

## Problems found and fixed in the previous round

| Problem | Fix |
| --- | --- |
| `vasundhra ago` returned 37 companies instead of 4 (and 6 similar searches) | A complete word is no longer joined to the next one to "repair" it |
| If no company had all the words, partial matches were shown without saying so | The page now says so |
| Text typed at the moment a company was closed could be lost | Closing no longer overwrites newer typing |
| Words in test files could change the generated CSS | Styles are now built from `src/` only |

The third problem was found by the complete rerun. After fixing it, I ran the complete suite again.

## Remaining limitations

### Important before submission

These are checks to do, not known bugs:

1. **Open it once on a real phone**, ideally an iPhone with Safari. Screen sizes were only simulated.
   Try a search, the filters, opening and closing a company, the theme switch, and scrolling with the
   sticky search bar while the keyboard is open.
2. **Open it once in Firefox.** Everything here ran in a Chromium browser.

Older browsers are part of the same risk: the site needs one from 2024 or later (`Map.groupBy`). On an
older browser it will not work.

### Acceptable for this assignment

| Limitation | Why it is acceptable |
| --- | --- |
| Two mistakes in one word can give a long list | The right companies are still included, and the page said it was guessing in all but 1 of 236 cases |
| `indra` is not read as "Infra" | It is the start of a real name. Correcting it would break that search |
| Words such as "the" or "company" are reported as not found | The right companies are still shown |
| Words of one or two letters are not corrected | Almost anything would match |
| Names typed in Hindi are not understood | The CSV has only English names |
| The "search is empty" message stays until something is typed, also while scrolling | It takes two lines on a phone and hides nothing important |
| Not tested with a screen reader | Keyboard use was tested. For a public launch, this should be tested |
| The development version slows down after opening hundreds of companies | Cause not found. Users only get the production version |
| A "Throttling navigation" browser warning | Seen only when a script opened hundreds of companies |

## Evidence

Everything is in [`test-evidence/`](test-evidence/):

| File | What it is |
| --- | --- |
| `browser-results.json` | Results of the final browser runs, both builds |
| `browser-check.js` | The browser suite |
| `fuzzy-check.mjs` | The fuzzy search check. Repeat it with `node test-evidence/fuzzy-check.mjs` (about 20 s) |
| `fuzzy-summary-before.json`, `fuzzy-summary-after.json` | All totals, before and after the fixes |
| `fuzzy-imperfect-before.csv`, `fuzzy-imperfect-after.csv` | Every search that was not exactly right |

SHA-256 fingerprints:

```
companies.csv      FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09
index-CnX9pqZx.js  3D8A44D160B62AC31D3A9C8B83F119BCF952FEBA54674BCD33422EB47941270B
index-Dxrv5RSM.css ED09F43DAD199A8E5BFEF861A2827B6C5F20EF8150FE8E619C32E9062BE48595
```
