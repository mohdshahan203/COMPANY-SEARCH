import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { formatDate, formatRupees, formatRupeesShort } from '../lib/format.js'
import Panel from './Panel.jsx'
import StatusBadge from './StatusBadge.jsx'

export default function CompanyDetails({ company, similar, onOpen, onClose }) {
  return (
    <Panel title="Company details" onClose={onClose}>
      <StatusBadge status={company.status} />
      <h3 className="mt-3 text-2xl font-semibold tracking-tight text-balance text-ink">
        {company.name}
      </h3>

      <dl className="mt-6 divide-y divide-line border-y border-line">
        <Row label="Registration number (CIN)">
          <span className="font-mono break-all">{company.cin}</span>
          <CopyButton key={company.cin} text={company.cin} />
        </Row>
        <Row label="Former name">
          {company.oldName || <span className="font-normal text-muted">None on record</span>}
        </Row>
        <Row label="State">{company.state}</Row>
        <Row label="Incorporated">{formatDate(company.incorporated)}</Row>
        <Row label="Paid-up capital">
          {formatRupees(company.capital)}
          <span className="block font-normal text-muted">{formatRupeesShort(company.capital)}</span>
        </Row>
      </dl>

      {similar.length > 0 && (
        <section className="mt-8">
          <h4 className="font-semibold text-ink">Easily confused with</h4>
          <p className="mt-1 text-sm text-muted">
            Different companies that have, or used to have, nearly the same name.
          </p>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
            {similar.map((other) => (
              <li key={other.cin}>
                <button
                  type="button"
                  onClick={() => onOpen(other.cin)}
                  className="w-full p-4 text-left hover:bg-canvas"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-medium text-ink">{other.name}</span>
                    <StatusBadge status={other.status} />
                  </span>
                  {other.oldName && (
                    <span className="mt-1 block text-sm text-body">Formerly {other.oldName}</span>
                  )}
                  <span className="mt-1.5 block text-sm text-body">
                    {other.state}, incorporated {formatDate(other.incorporated)}
                  </span>
                  <span className="mt-0.5 block font-mono text-sm text-muted">{other.cin}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Panel>
  )
}

function Row({ label, children }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-medium text-ink tabular-nums">{children}</dd>
    </div>
  )
}

function CopyButton({ text }) {
  const [state, setState] = useState('idle')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('failed') // the browser can refuse clipboard access
    }
    setTimeout(() => setState('idle'), 2000)
  }

  const Icon = state === 'copied' ? Check : Copy
  const label = { idle: 'Copy CIN', copied: 'Copied', failed: 'Select the number to copy it' }[state]
  return (
    <button
      type="button"
      onClick={copy}
      className="mt-1 flex min-h-11 items-center gap-1.5 text-sm font-medium text-link hover:text-link-strong lg:min-h-8"
    >
      <Icon aria-hidden="true" className="size-4" />
      <span aria-live="polite">{label}</span>
    </button>
  )
}
