import { useState } from 'react'

// Cuts a list that is already in the browser into pages.
//   const { visible, pages, setPage } = usePages(shown, `${search}|${status}`)
//   visible: the items of the current page
//   pages: what <Pager list={pages} /> needs
// key: when it changes (a new search or filter) the list starts at page 1 again.
export function usePages(items, key = '', perPage = 8) {
  const [state, setState] = useState({ key, page: 1 })

  const lastPage = Math.max(1, Math.ceil(items.length / perPage))
  // A delete can leave fewer pages than before.
  const page = Math.min(state.key === key ? state.page : 1, lastPage)
  const start = (page - 1) * perPage
  const visible = items.slice(start, start + perPage)

  return {
    visible,
    pages: { current_page: page, last_page: lastPage, from: start + 1, to: start + visible.length, total: items.length },
    setPage: (next) => setState({ key, page: next }),
  }
}
