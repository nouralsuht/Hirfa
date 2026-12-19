import { useState } from 'react'
import { useDispatch } from 'react-redux'
import AdminIcon from '../../components/admin/AdminIcon'
import { Avatar, ListState, Notice, PageHead } from '../../components/admin/ui'
import { useLoad } from '../../features/admin/useLoad'
import { fetchCurrentUser } from '../../features/auth/authSlice'
import { instructorService } from '../../features/instructor/instructorService'
import { useUnsavedWarning } from '../../features/instructor/useUnsavedWarning'
import { fileUrl } from '../../features/learning/learningService'
import { Field, FormError, UploadField } from './builder/parts'
import { useSave } from './builder/useSave'

function ProfileForm({ profile }) {
  const dispatch = useDispatch()
  const save = useSave()
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState({
    name: profile.name || '',
    phone: profile.phone || '',
    profile_image: profile.profile_image || '',
    city: profile.city || '',
    specialization: profile.specialization || '',
    experience_years: profile.experience_years === null ? '' : String(profile.experience_years),
    bio: profile.bio || '',
    teaching_experience: profile.teaching_experience || '',
    portfolio_url: profile.portfolio_url || '',
  })
  const [savedForm, setSavedForm] = useState(form)
  useUnsavedWarning(JSON.stringify(form) !== JSON.stringify(savedForm) && !save.busy)
  const set = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    setNotice(null)
    const result = await save.run(() =>
      instructorService.updateProfile({
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        profile_image: form.profile_image.trim() || null,
        experience_years: Number(form.experience_years),
        teaching_experience: form.teaching_experience.trim() || null,
        portfolio_url: form.portfolio_url.trim() || null,
      }),
    )
    if (!result) return

    setSavedForm(form)
    setNotice({ tone: 'good', text: 'Your profile is saved.' })
    window.scrollTo(0, 0)
    // The sidebar shows the name, so read the account again.
    dispatch(fetchCurrentUser())
  }

  return (
    <form className="cb-step" onSubmit={submit}>
      <Notice notice={notice} onClose={() => setNotice(null)} />

      <section className="ad-card">
        <div>
          <h2>Account</h2>
          <p className="ad-muted">Your name and photo are shown on your course pages.</p>
        </div>

        <div className="se-photo">
          {form.profile_image ? <img src={fileUrl(form.profile_image)} alt="" /> : <Avatar name={form.name} />}
          <UploadField
            label="Profile Photo"
            hint="A square JPG, PNG or WebP picture. Paste a link or upload one."
            value={form.profile_image}
            onChange={(value) => setForm((current) => ({ ...current, profile_image: value }))}
            accept="image/jpeg,image/png,image/webp"
            placeholder="https://…"
          />
        </div>

        <div className="cb-row is-two">
          <Field label="Full Name" required error={save.errors.name?.[0]}>
            <input value={form.name} onChange={set('name')} maxLength={255} required autoComplete="name" />
          </Field>
          <Field label="Email" hint="The email you sign in with. It cannot be changed here.">
            <input value={profile.email} readOnly />
          </Field>
        </div>
        <div className="cb-row is-two">
          <Field label="Phone (optional)">
            <input type="tel" value={form.phone} onChange={set('phone')} maxLength={30} autoComplete="tel" />
          </Field>
          <Field label="City" required error={save.errors.city?.[0]}>
            <input value={form.city} onChange={set('city')} maxLength={120} required />
          </Field>
        </div>
      </section>

      <section className="ad-card">
        <div>
          <h2>Craft Profile</h2>
          <p className="ad-muted">What you make and teach. Students read this before they enroll.</p>
        </div>

        <div className="cb-row is-wide-first">
          <Field label="Specialization" required error={save.errors.specialization?.[0]}>
            <input value={form.specialization} onChange={set('specialization')} maxLength={255} required placeholder="For example: Wheel-thrown stoneware" />
          </Field>
          <Field label="Years of Experience" required error={save.errors.experience_years?.[0]}>
            <input type="number" min="0" max="80" value={form.experience_years} onChange={set('experience_years')} required />
          </Field>
        </div>
        <Field label="Bio" required error={save.errors.bio?.[0]} hint="At least 30 characters.">
          <textarea rows={5} value={form.bio} onChange={set('bio')} minLength={30} maxLength={5000} required />
        </Field>
        <Field label="Teaching Experience (optional)">
          <textarea rows={3} value={form.teaching_experience} onChange={set('teaching_experience')} maxLength={5000} />
        </Field>
        <Field label="Portfolio Link (optional)">
          <input type="url" value={form.portfolio_url} onChange={set('portfolio_url')} maxLength={255} placeholder="https://…" />
        </Field>
      </section>

      <FormError error={save.error} />

      <div className="gr-actions">
        <button type="submit" className="pill-button" disabled={save.busy}>
          <AdminIcon name="check" size={18} />
          {save.busy ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

// The instructor's own account and craft profile.
export default function InstructorSettingsPage() {
  const profile = useLoad('profile', instructorService.profile)

  return (
    <div className="ad-page">
      <PageHead eyebrow="Instructor Studio" heading="Settings" lead="Your account details and the craft profile students see." />
      <div className="in-settings-content">
        {!profile.data ? <ListState loading={profile.loading} error={profile.error} onRetry={profile.reload} /> : <ProfileForm profile={profile.data} />}
      </div>
    </div>
  )
}
