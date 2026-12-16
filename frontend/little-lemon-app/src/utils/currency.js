/**
 * Formats numeric monetary values in Sri Lankan Rupees (LKR),
 * e.g. `Rs. 1,250`, `Rs. 950`, `Rs. 350` (showing 2 decimals only when non-integer).
 */
export function formatLKR(amount) {
  const numeric = Number(amount ?? 0)
  if (!Number.isFinite(numeric)) {
    return 'Rs. 0'
  }
  const isWhole = Math.abs(numeric - Math.round(numeric)) < 0.005
  return `Rs. ${numeric.toLocaleString('en-LK', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  })}`
}

export default formatLKR
