// Small line icons for the admin area. name: one of the keys below.
const shapes = {
  dashboard: <path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.500" />
      <path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500a6 6 0 0 1 3.500 5.500" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.400 0 2-1 2-2 0-1.500-1-1.700-1-3 0-1 .800-2 2-2h2a4 4 0 0 0 4-4c0-4-4-7-9-7z" />
      <circle cx="7.500" cy="11.500" r="1" />
      <circle cx="10.500" cy="7.500" r="1" />
      <circle cx="15" cy="7.500" r="1" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6z" />
      <path d="M8.500 12l2.500 2.500 4.500-5" />
    </>
  ),
  book: (
    <>
      <path d="M5 4h13v16H7a2 2 0 0 1-2-2z" />
      <path d="M5 18a2 2 0 0 1 2-2h11M9 8h5" />
    </>
  ),
  tag: (
    <>
      <path d="M3.500 12.500V4.500h8l9 9-8 8z" />
      <circle cx="8" cy="9" r="1.300" />
    </>
  ),
  card: (
    <>
      <path d="M3 6h18v12H3z" />
      <path d="M3 10h18M7 15h4" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />,
  logout: <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.500" />
      <path d="M16 16l4.500 4.500" />
    </>
  ),
  eye: (
    <>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" />
      <circle cx="12" cy="12" r="2.800" />
    </>
  ),
  block: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.700 5.700l12.600 12.600" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.500l3 3 5-6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5M14 11v5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  refresh: <path d="M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5" />,
  archive: <path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4" />,
  restore: <path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  school: <path d="M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.500V16c1.500 1.500 3.300 2 5.500 2s4-.500 5.500-2v-4.500M21.500 9.500V15" />,
  library: <path d="M4 5h4v15H4zM10 5h4v15h-4zM15.500 7l3.800-1 3.200 13-3.800 1z" />,
  warning: <path d="M12 4l9.500 16h-19zM12 10v4.500M12 17.300v.200" />,
  spark: <path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18.500 15l.800 2.200 2.200.800-2.200.800-.800 2.200-.800-2.200-2.200-.800 2.200-.800z" />,
  grading: <path d="M4 6h10M4 11h10M4 16h6M14.500 16.500l2.500 2.500 4.500-5.500" />,
  review: <path d="M4 5h16v11H9l-5 4zM9.500 10.500l1.800 1.800 3.400-3.800" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100" />
    </>
  ),
  file: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6" />,
  hammer: <path d="M4 20l9-9M11.500 5.500l3-2.500 6.500 6.500-2.500 3zM13 7l4 4" />,
  image: <path d="M4 5h16v14H4zM4 16l4.500-4.500 3.500 3.500 3-3 5 5M15.500 9.500h.010" />,
}

export default function AdminIcon({ name, size = 20 }) {
  return (
    <svg
      className="ad-icon"
      data-icon={name}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.700"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  )
}
