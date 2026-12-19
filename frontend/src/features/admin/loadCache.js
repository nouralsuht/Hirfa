// What useLoad() loaded last, by key. When a page is opened again its last
// data shows at once, while the fresh data is loaded in the background.
//
// The cache is emptied after every change that is sent to the backend (a POST,
// PUT or DELETE, see api/axios.js). Signing in and out are such requests too,
// so one user never sees what was loaded for another.
const cache = new Map()
const LIMIT = 100

export const loadCache = {
  has: (key) => cache.has(key),
  get: (key) => cache.get(key),
  set(key, data) {
    if (cache.size >= LIMIT) cache.clear()
    cache.set(key, data)
  },
  clear: () => cache.clear(),
}
