import { useState } from 'react'
import AdminIcon from '../../components/admin/AdminIcon'
import { Confirm, ListState, Notice, Overlay, PageHead, Pager } from '../../components/admin/ui'
import CraftIcon from '../../components/landing/CraftIcon'
import { adminService, messageOf } from '../../features/admin/adminService'
import { count } from '../../features/admin/format'
import { useLoad } from '../../features/admin/useLoad'

const blank = { name: '', description: '', image: '' }

// "Candle making" -> "candle-making", the same way the backend builds the slug.
function slugOf(name) {
  return name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function Thumb({ category }) {
  const isLink = /^(https?:)?\//.test(category.image || '')
  return (
    <span className="ad-thumb">
      {isLink ? <img src={category.image} alt="" loading="lazy" /> : <CraftIcon slug={category.slug} size={28} />}
    </span>
  )
}

const PER_PAGE = 8

export default function AdminCategoriesPage() {
  const list = useLoad('categories', adminService.categories)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null) // null, or { id?, name, description, image }
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState(null)

  const categories = list.data || []
  const shown = categories.filter((category) => `${category.name} ${category.slug}`.toLowerCase().includes(search.trim().toLowerCase()))

  // All categories come in one answer, so the pages are cut here, 8 on each.
  const lastPage = Math.max(1, Math.ceil(shown.length / PER_PAGE))
  const currentPage = Math.min(page, lastPage) // a delete or a search can leave fewer pages
  const start = (currentPage - 1) * PER_PAGE
  const visible = shown.slice(start, start + PER_PAGE)
  const pages = { current_page: currentPage, last_page: lastPage, from: start + 1, to: start + visible.length, total: shown.length }

  function open(category) {
    setFormError('')
    setEditing(category ? { id: category.id, name: category.name, description: category.description || '', image: category.image || '' } : blank)
  }

  function update(event) {
    setEditing((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setFormError('')

    const details = { name: editing.name.trim(), description: editing.description.trim() || null, image: editing.image.trim() || null }
    try {
      if (editing.id) await adminService.updateCategory(editing.id, details)
      else await adminService.createCategory(details)

      setNotice({ tone: 'good', text: editing.id ? `"${details.name}" is updated.` : `"${details.name}" is added.` })
      setEditing(null)
      list.reload()
    } catch (error) {
      setFormError(messageOf(error, 'Could not save this category.'))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await adminService.deleteCategory(removing.id)
      setNotice({ tone: 'good', text: `"${removing.name}" is deleted.` })
      list.reload()
    } catch (error) {
      setNotice({ tone: 'bad', text: messageOf(error, 'Could not delete this category.') })
    } finally {
      setBusy(false)
      setRemoving(null)
    }
  }

  return (
    <div className="ad-page">
      <PageHead
        eyebrow={`Craft Taxonomy · ${count(categories.length)} Categories`}
        heading="Categories Management"
        lead="Organize the handmade craft disciplines, their URL slugs and cover images."
      >
        <button type="button" className="pill-button" onClick={() => open(null)}>
          <AdminIcon name="plus" size={18} />
          Add Category
        </button>
      </PageHead>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <section className="ad-toolbar">
        <label className="ad-search">
          <AdminIcon name="search" size={18} />
          <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search categories…" aria-label="Search categories" />
        </label>
      </section>

      <section className="ad-card is-table">
        {list.loading || list.error || shown.length === 0 ? (
          <ListState
            loading={list.loading}
            error={list.error}
            onRetry={list.reload}
            empty={categories.length === 0 ? 'No categories yet. Add the first craft category.' : 'No categories match your search.'}
          />
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>Image</th><th>Category Name</th><th>Slug</th><th>Courses</th><th className="ad-actions-head">Actions</th></tr>
              </thead>
              <tbody>
                {visible.map((category) => (
                  <tr key={category.id}>
                    <td><Thumb category={category} /></td>
                    <td>
                      <div className="ad-two-lines">
                        <strong>{category.name}</strong>
                        {category.description && <span>{category.description}</span>}
                      </div>
                    </td>
                    <td><code>/{category.slug}</code></td>
                    <td className="ad-number">{count(category.courses_count)}</td>
                    <td>
                      <div className="ad-actions">
                        <button type="button" className="ad-icon-button" onClick={() => open(category)} aria-label={`Edit ${category.name}`} title="Edit">
                          <AdminIcon name="edit" />
                        </button>
                        <button
                          type="button"
                          className="ad-icon-button is-bad"
                          disabled={category.courses_count > 0}
                          onClick={() => setRemoving(category)}
                          aria-label={`Delete ${category.name}`}
                          title={category.courses_count > 0 ? 'Used by courses, so it cannot be deleted' : 'Delete'}
                        >
                          <AdminIcon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!list.loading && !list.error && <Pager list={pages} noun="categories" onChange={setPage} />}
      </section>

      {editing && (
        <Overlay eyebrow="Craft Taxonomy" heading={editing.id ? 'Edit Category' : 'Add Category'} onClose={() => setEditing(null)}>
          <form className="ad-form" onSubmit={save}>
            <label className="ad-field">
              <span>Category Name</span>
              <input name="name" value={editing.name} onChange={update} maxLength={255} required />
            </label>
            <label className="ad-field">
              <span>URL Slug</span>
              <input value={slugOf(editing.name)} readOnly aria-describedby="slug-help" />
              <small id="slug-help">Made from the name automatically.</small>
            </label>
            <label className="ad-field">
              <span>Description (optional)</span>
              <textarea name="description" rows={3} value={editing.description} onChange={update} maxLength={2000} />
            </label>
            <label className="ad-field">
              <span>Cover Image link (optional)</span>
              <input name="image" value={editing.image} onChange={update} maxLength={255} placeholder="https://…" />
            </label>
            {formError && <p className="ad-error" role="alert">{formError}</p>}
            <div className="ad-form-actions">
              <button type="button" className="pill-button is-outline" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
              <button type="submit" className="pill-button" disabled={busy || !editing.name.trim()}>{busy ? 'Saving…' : 'Save Category'}</button>
            </div>
          </form>
        </Overlay>
      )}

      {removing && (
        <Confirm
          danger
          heading="Delete this category?"
          text={`"${removing.name}" will be removed. This cannot be undone.`}
          action="Delete category"
          busy={busy}
          onConfirm={remove}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  )
}
