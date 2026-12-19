// "Free" or the price in Jordanian dinars, e.g. "18 JOD".
export function priceLabel(price) {
  const amount = Number(price)
  if (!amount) return 'Free'
  return `${Number.isInteger(amount) ? amount : amount.toFixed(2)} JOD`
}
