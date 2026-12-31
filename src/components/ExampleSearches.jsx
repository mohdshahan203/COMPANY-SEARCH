/** Shown before anything is typed. Each example teaches one thing the search can do. */
const EXAMPLES = [
  { query: 'kaveria fods', teaches: 'Misspelled name' },
  { query: 'Everline Foods Pvt Ltd', teaches: 'Former name' },
  { query: 'U63241UP2023PTC100000', teaches: 'Registration number' },
  { query: 'manthan logistics telangana', teaches: 'Name and state' },
]

export default function ExampleSearches({ onSelect }) {
  return (
    <section aria-label="Example searches" className="pt-3">
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
        {EXAMPLES.map(({ query, teaches }) => (
          <li key={query}>
            <button
              type="button"
              onClick={() => onSelect(query)}
              className="group w-full min-w-0 py-2 text-left"
            >
              <span className="block text-sm text-muted">{teaches}</span>
              <span className="block truncate text-sm font-medium text-link group-hover:underline">
                {query}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
