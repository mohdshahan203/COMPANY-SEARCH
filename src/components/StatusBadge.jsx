// The text always carries the meaning; colour only makes it faster to scan.
const STYLES = {
  Active: 
    'bg-emerald-50 text-emerald-800 ring-emerald-700/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25',
  'Strike Off': 
    'bg-red-50 text-red-800 ring-red-700/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/25',
  'Under Liquidation': 
    'bg-amber-50 text-amber-900 ring-amber-700/25 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-400/25',
  Amalgamated: 
    'bg-slate-100 text-slate-700 ring-slate-500/25 dark:bg-slate-400/10 dark:text-slate-300 dark:ring-slate-400/25',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap ring-1 ring-inset ${STYLES[status] ?? STYLES.Amalgamated}`}
    >
      {status}
    </span>
  )
}
