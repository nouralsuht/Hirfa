import { useState } from 'react'
import AdminIcon from '../../../components/admin/AdminIcon'
import { Confirm, Overlay } from '../../../components/admin/ui'
import { priceLabel } from '../../../components/landing/price'
import { instructorService } from '../../../features/instructor/instructorService'
import { Check, Field, FormError, StepHead } from './parts'
import { useSave } from './useSave'

const blank = { name: '', description: '', quantity: '', estimated_cost: '0', is_required: true }

function MaterialForm({ courseId, material, onClose, onSaved }) {
  const save = useSave()
  const [form, setForm] = useState(
    material
      ? { name: material.name, description: material.description || '', quantity: material.quantity || '', estimated_cost: String(Number(material.estimated_cost)), is_required: Boolean(material.is_required) }
      : blank,
  )
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const details = { ...form, name: form.name.trim(), estimated_cost: Number(form.estimated_cost) || 0, image: material?.image || null }
    const result = await save.run(() => (material ? instructorService.updateMaterial(material.id, details) : instructorService.createMaterial(courseId, details)))
    if (result) onSaved()
  }

  return (
    <Overlay eyebrow="Materials & Tools" heading={material ? 'Edit Material' : 'Add Material'} onClose={onClose}>
      <form className="ad-form" onSubmit={submit}>
        <Field label="Name">
          <input value={form.name} onChange={set('name')} maxLength={255} required placeholder="Speckled Stoneware Clay" />
        </Field>
        <div className="cb-row is-two">
          <Field label="Quantity">
            <input value={form.quantity} onChange={set('quantity')} maxLength={100} required placeholder="10 lb bag" />
          </Field>
          <Field label="Estimated Cost (JOD)">
            <input type="number" min="0" max="99999" step="0.01" value={form.estimated_cost} onChange={set('estimated_cost')} required />
          </Field>
        </div>
        <Field label="Description" hint="What it is for, or what to look for when buying it.">
          <textarea rows={3} value={form.description} onChange={set('description')} maxLength={2000} required />
        </Field>
        <Check label="Required (students cannot follow the course without it)" checked={form.is_required} onChange={(value) => setForm((current) => ({ ...current, is_required: value }))} />
        <FormError error={save.error} />
        <div className="ad-form-actions">
          <button type="button" className="pill-button is-outline" onClick={onClose} disabled={save.busy}>Cancel</button>
          <button type="submit" className="pill-button" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save Material'}</button>
        </div>
      </form>
    </Overlay>
  )
}

// Step 3: the materials and tools a student needs.
export default function MaterialsStep({ course, reload }) {
  const save = useSave()
  const [editing, setEditing] = useState(null) // null, 'new' or a material
  const [removing, setRemoving] = useState(null)

  const materials = course.materials
  const total = (list) => list.reduce((sum, material) => sum + Number(material.estimated_cost || 0), 0)

  async function remove() {
    const result = await save.run(() => instructorService.deleteMaterial(removing.id))
    setRemoving(null)
    if (result) reload()
  }

  return (
    <div className="cb-step">
      <StepHead step={3} heading="Materials & Tools" lead="List what students need before they start. The list is shown on the course page with the estimated cost.">
        <button type="button" className="pill-button" onClick={() => setEditing('new')}>
          <AdminIcon name="plus" size={18} />
          Add Material
        </button>
      </StepHead>

      {materials.length === 0 ? (
        <p className="ad-card ad-muted">No materials yet. This step is optional, but a list helps students prepare.</p>
      ) : (
        <>
          <p className="ad-muted">
            Estimated cost: {priceLabel(total(materials.filter((material) => material.is_required)))} required · {priceLabel(total(materials))} all-in
          </p>
          <ul className="cb-items">
            {materials.map((material) => (
              <li key={material.id} className="ad-card">
                <div>
                  <strong>{material.name}</strong>
                  <span className="ad-muted">Quantity: {material.quantity} · Est. cost: {priceLabel(material.estimated_cost)}</span>
                  {material.description && <p>{material.description}</p>}
                </div>
                <span className={`ad-badge${material.is_required ? ' is-good' : ''}`}>{material.is_required ? 'Required' : 'Optional'}</span>
                <div className="ad-actions">
                  <button type="button" className="ad-icon-button" onClick={() => setEditing(material)} aria-label={`Edit ${material.name}`} title="Edit">
                    <AdminIcon name="edit" size={18} />
                  </button>
                  <button type="button" className="ad-icon-button is-bad" onClick={() => setRemoving(material)} aria-label={`Delete ${material.name}`} title="Delete">
                    <AdminIcon name="trash" size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <FormError error={save.error} />

      {editing && (
        <MaterialForm
          courseId={course.id}
          material={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}

      {removing && <Confirm danger heading="Delete this material?" text={`"${removing.name}" will be removed from the list.`} action="Delete material" busy={save.busy} onConfirm={remove} onClose={() => setRemoving(null)} />}
    </div>
  )
}
