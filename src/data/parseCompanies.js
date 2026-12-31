import Papa from 'papaparse'

const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
]

/**
 * Turns CSV text into company objects. Values are kept exactly as written in
 * the file; only the capital becomes a number, so that it can be sorted.
 */
export function parseCompanies(csvText) {
  const { data, meta } = Papa.parse(csvText, { header: true, skipEmptyLines: true })

  const missing = REQUIRED_COLUMNS.filter((column) => !meta.fields?.includes(column))
  if (missing.length > 0) {
    throw new Error(`The company file is missing these columns: ${missing.join(', ')}`)
  }

  return data.map((row) => ({
    cin: row.company_number,
    name: row.name,
    oldName: row.old_name,
    state: row.state,
    incorporated: row.incorporated,
    status: row.status,
    capital: Number(row.paid_up_capital_inr),
  }))
}
