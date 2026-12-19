// Indian number format: lakh grouping (₹1,00,000), no decimals.
const formatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

/** ₹1,299 · ₹12,499 · ₹1,00,000. Negative amounts read as −₹200. */
export function formatINR(amount: number): string {
  const rupees = Math.round(amount)
  const sign = rupees < 0 ? '−' : ''
  return `${sign}₹${formatter.format(Math.abs(rupees))}`
}

/** Whole-number percentage off MRP, rounded down so we never overstate a deal. */
export function discountPercent(price: number, mrp: number): number {
  if (mrp <= 0 || price >= mrp) return 0
  return Math.floor(((mrp - price) / mrp) * 100)
}
