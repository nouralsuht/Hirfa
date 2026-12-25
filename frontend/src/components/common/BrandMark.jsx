// The Hirfa mark: a painter's palette with three dabs of paint, and a brush.
// Its colours come from CSS variables, so a dark place can turn it light:
//   --mark-ball (the palette), --mark-strand (the bristles and one dab),
//   --mark-thread (the brush handle and one dab), --mark-dab (the green dab)
export default function BrandMark({ size = 40 }) {
  return (
    <svg className="brand-symbol" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* the palette, with its thumb hole */}
      <path
        fillRule="evenodd"
        fill="var(--mark-ball, #3b281b)"
        d="M23 5C11.500 5 3 13 3 23.500S11 42 21 42c4 0 5.500-2.600 4.300-5.600-1.200-3.100.6-6.400 4.200-6.400H34c5.500 0 10-3.400 10-8.800C44 12 35 5 23 5zM13.500 27a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600z"
      />

      {/* three dabs of paint */}
      <circle cx="11.500" cy="18.500" r="3.400" fill="var(--mark-thread, #a66032)" />
      <circle cx="20.500" cy="12" r="3.400" fill="var(--mark-dab, #a9b78a)" />
      <circle cx="31.500" cy="13.500" r="3.400" fill="var(--mark-strand, #f8f5f0)" />

      {/* the brush, resting on the palette: bristles, metal band, handle */}
      <g transform="translate(25.500 21) rotate(-38)">
        <path d="M0 0c2.200 2.200 3.200 5 2.700 8h-5.400c-.5-3 .5-5.800 2.700-8z" fill="var(--mark-strand, #f8f5f0)" />
        <path d="M-2.700 8h5.400v4h-5.400z" fill="#bba38d" />
        <path d="M-2.500 12h5l-1.300 19h-2.400z" fill="var(--mark-thread, #a66032)" />
      </g>
    </svg>
  )
}
