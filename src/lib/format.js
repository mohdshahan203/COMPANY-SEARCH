const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const shortNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
const longDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })

/** 14200000 -> "₹1,42,00,000" */
export const formatRupees = (amount) => rupees.format(amount)

/** 14200000 -> "₹1.42 crore", the way Indian professionals say it */
export function formatRupeesShort(amount) {
  const [unit, label] = amount >= 1e7 ? [1e7, 'crore'] : [1e5, 'lakh']
  return `₹${shortNumber.format(amount / unit)} ${label}`
}

/** "2023-07-22" -> "22 Jul 2023". UTC, so the day can't shift with the user's time zone. */
export const formatDate = (isoDate) => longDate.format(new Date(isoDate))

/** 1 -> "1 company", 2 -> "2 companies" */
export const countCompanies = (count) =>
  `${count.toLocaleString('en-IN')} ${count === 1 ? 'company' : 'companies'}`
