import { History } from 'lucide-react'
import { formatDate, formatRupees } from '../lib/format.js'
import Highlight from './Highlight.jsx'
import StatusBadge from './StatusBadge.jsx'

/**
 * One result. Every field that tells two same-named companies apart is visible
 * without a click, always in the same position so that cards compare by eye.
 */
export default function CompanyCard({ result, sameNameCount, onOpen }) {
  const { company, matchedOn, words } = result
  const matchedOldName = matchedOn === 'oldName'

  return (
    <article className="offscreen-skip relative rounded-xl border border-line bg-surface p-4 transition-[border-color] hover:border-link/50 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h3 className="min-w-0 text-base font-semibold text-ink sm:text-lg">
          <button
            type="button"
            onClick={() => onOpen(company.cin)}
            // The ::after covers the card, so all of it is clickable but it stays one button.
            className="rounded-sm text-left after:absolute after:inset-0 after:rounded-xl"
          >
            <Highlight text={company.name} words={matchedOn === 'name' ? words : null} />
          </button>
        </h3>
        <StatusBadge status={company.status} />
      </div>

      {company.oldName && (
        <p
          className={`mt-1.5 flex items-start gap-1.5 text-sm ${matchedOldName ? 'font-medium text-ink' : 'text-muted'}`}
        >
          <History aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            Formerly <Highlight text={company.oldName} words={matchedOldName ? words : null} />
          </span>
        </p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm md:grid-cols-[1.7fr_1fr_1fr_1fr]">
        <Field label="CIN" className="col-span-2 md:col-span-1">
          <span className={`font-mono ${matchedOn === 'number' ? 'bg-brand-soft' : ''}`}>
            {company.cin}
          </span>
        </Field>
        <Field label="State">{company.state}</Field>
        <Field label="Incorporated">{formatDate(company.incorporated)}</Field>
        <Field label="Paid-up capital">{formatRupees(company.capital)}</Field>
      </dl>

      {sameNameCount > 1 && (
        <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
          {sameNameCount} companies have this exact name. Check the CIN, state and date.
        </p>
      )}
    </article>
  )
}

function Field({ label, className = '', children }) {
  return (
    <div className={className}>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink tabular-nums">{children}</dd>
    </div>
  )
}
