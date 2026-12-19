// 1840.5 -> "1,840.5 JOD"
export function money(value, currency = 'JOD') {
  return `${Number(value || 0).toLocaleString('en', { maximumFractionDigits: 2 })} ${currency || 'JOD'}`
}

export function count(value) {
  return Number(value || 0).toLocaleString('en')
}

// 12 of 48 -> "25%". Nothing to divide by -> "0%".
export function share(part, total) {
  return total ? `${Math.round((part / total) * 1000) / 10}%` : '0%'
}

// A rate from the reports: 78.4 -> "78.4%", null -> "–"
export function rate(value) {
  return value == null ? '–' : `${value}%`
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
}

export function title(word = '') {
  return word.charAt(0).toUpperCase() + word.slice(1).replace(/_/g, ' ')
}
