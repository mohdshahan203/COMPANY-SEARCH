import { toWords } from '../search/text.js'

/** Marks the words that matched, so it is clear why a company is in the results. */
export default function Highlight({ text, words }) {
  if (!words?.size) return text
  return text.split(/([^A-Za-z0-9]+)/).map((part, index) => {
    const [word] = toWords(part)
    return word && words.has(word) ? (
      <mark key={index} className="rounded-xs bg-brand-soft text-link-strong">
        {part}
      </mark>
    ) : (
      part
    )
  })
}
