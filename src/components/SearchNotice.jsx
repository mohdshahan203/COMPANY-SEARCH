const quote = (word) => `“${word}”`
const list = (words) => new Intl.ListFormat('en', { type: 'conjunction' }).format(words)
const either = (words) => new Intl.ListFormat('en', { type: 'disjunction' }).format(words)
const capitalise = (word) => word[0].toUpperCase() + word.slice(1)

/**
 * Says what the search did with the query. Correcting a name silently would be
 * risky here: the user must know that the result isn't literally what they typed.
 */
export default function SearchNotice({ corrections, ignored, partial, formerNameCount }) {
  const messages = []

  if (corrections.length > 0) {
    const typed = corrections.map((c) => c.typed).join(' ')
    const meant = corrections.map((c) => either(c.meant.map(capitalise))).join(' ')
    messages.push(`No exact match for ${quote(typed)}. Showing results for ${quote(meant)}.`)
  }
  if (ignored.length > 0) {
    messages.push(`No company matches ${list(ignored.map(quote))}. Showing the rest of your search.`)
  }
  if (partial) {
    messages.push('No company has all of these words. Showing companies that match some of them.')
  }
  if (formerNameCount > 0) {
    messages.push(
      formerNameCount === 1
        ? '1 result matched on a former name and is shown under its current name.'
        : `${formerNameCount} results matched on a former name and are shown under their current names.`,
    )
  }
  if (messages.length === 0) return null

  return (
    <div className="mb-4 space-y-1 rounded-xl bg-brand-soft px-4 py-3 text-sm text-link-strong">
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  )
}
