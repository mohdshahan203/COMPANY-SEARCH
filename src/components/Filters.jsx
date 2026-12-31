/** The same component is used in the laptop sidebar and in the phone panel. */
export default function Filters({ options, counts, selected, onChange }) {
  return (
    <div className="space-y-7">
      <FilterGroup
        title="Company status"
        options={options.statuses}
        counts={counts.statuses}
        selected={selected.statuses}
        onChange={(statuses) => onChange({ statuses })}
      />
      <FilterGroup
        title="State"
        options={options.states}
        counts={counts.states}
        selected={selected.states}
        onChange={(states) => onChange({ states })}
      />
    </div>
  )
}

function FilterGroup({ title, options, counts, selected, onChange }) {
  const toggle = (option) =>
    onChange(
      selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option],
    )

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-ink">{title}</legend>
      {options.map((option) => {
        const count = counts[option] ?? 0
        return (
          <label
            key={option}
            className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 text-base hover:bg-line/50 lg:min-h-9 lg:text-sm"
          >
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => toggle(option)}
              className="size-4 shrink-0 accent-brand"
            />
            <span className="flex-1">{option}</span>
            <span className="text-sm text-muted tabular-nums">{count}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
