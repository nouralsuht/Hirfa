// Line icons for the craft categories. The icon is picked from the category
// slug, so a new category such as "wheel-pottery" still gets a fitting icon.

const icons = {
  pottery: (
    <>
      <path d="M19 6h10" />
      <path d="M20 6c0 5-8 9-8 19 0 9 5 15 12 15s12-6 12-15c0-10-8-14-8-19" />
      <path d="M13 22h22M14 31h20" />
    </>
  ),
  yarn: (
    <>
      <circle cx="23" cy="23" r="15" />
      <path d="M11 16c8 2 16 8 20 18M9 25c7 0 14 5 17 12M17 9c8 3 15 10 18 20" />
      <path d="M34 34c3 4 6 5 9 3" />
    </>
  ),
  embroidery: (
    <>
      <circle cx="24" cy="27" r="15" />
      <path d="M21 8h6v4h-6z" />
      <path d="M24 37V24M24 24c-4-1-5-5-3-8 2 2 3 4 3 8zM24 24c4-1 5-5 3-8-2 2-3 4-3 8zM24 32c-3 0-5-2-5-4M24 30c3 0 5-2 5-4" />
    </>
  ),
  macrame: (
    <>
      <path d="M8 9h32" />
      <path d="M14 9v9l10 8 10-8V9M24 9v17M14 18l10 8M24 26l-8 7v7M24 26l8 7v7M24 26v15" />
    </>
  ),
  candle: (
    <>
      <path d="M24 5c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" />
      <path d="M24 17v4M15 21h18v20H15z" />
      <path d="M15 27c3 0 3 3 6 3" />
    </>
  ),
  jewelry: (
    <>
      <path d="M14 9h20l8 11-18 20L6 20z" />
      <path d="M6 20h36M18 9l-4 11 10 20 10-20-4-11" />
    </>
  ),
  wood: (
    <>
      <circle cx="24" cy="24" r="16" />
      <circle cx="24" cy="24" r="9.5" />
      <circle cx="24" cy="24" r="3" />
      <path d="M24 8v6" />
    </>
  ),
  painting: (
    <>
      <path d="M24 7C14 7 6 14 6 24s8 17 17 17c3 0 4-2 4-4 0-3 2-4 5-4h4c4 0 6-3 6-8C42 14 34 7 24 7z" />
      <circle cx="14" cy="23" r="2" />
      <circle cx="20" cy="15" r="2" />
      <circle cx="29" cy="15" r="2" />
      <circle cx="35" cy="22" r="2" />
    </>
  ),
  generic: (
    <>
      <circle cx="14" cy="35" r="5" />
      <circle cx="34" cy="35" r="5" />
      <path d="M17 31L34 7M31 31L14 7" />
    </>
  ),
}

const keywords = [
  ['pottery', ['potter', 'ceramic', 'clay']],
  ['yarn', ['crochet', 'knit', 'yarn', 'wool']],
  ['embroidery', ['embroider', 'sew', 'stitch', 'textile', 'quilt']],
  ['macrame', ['macram', 'weav', 'knot']],
  ['candle', ['candle', 'soap', 'wax']],
  ['jewelry', ['jewel', 'bead', 'resin']],
  ['wood', ['wood', 'carv']],
  ['painting', ['paint', 'draw', 'calligraph', 'art']],
]

function iconFor(slug) {
  const text = (slug || '').toLowerCase()
  const match = keywords.find(([, words]) => words.some((word) => text.includes(word)))
  return icons[match ? match[0] : 'generic']
}

export default function CraftIcon({ slug, size = 48 }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconFor(slug)}
    </svg>
  )
}
