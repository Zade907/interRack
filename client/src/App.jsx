import { useEffect, useState } from 'react'

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected']
const emptyForm = { company: '', role: '', applicationDate: '', status: 'Applied', notes: '' }
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

async function requestApplications(path = '', options = {}) {
  const { body, ...requestOptions } = options
  const response = await fetch(`/api/applications${path}`, {
    ...requestOptions,
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })

  if (response.status === 204) return

  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new Error(data?.message || 'The API is unavailable. Check that the server is running and try again.')
  }

  return data
}

export default function App() {
  const [records, setRecords] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [requestNumber, setRequestNumber] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    requestApplications('', { signal: controller.signal })
      .then(setRecords)
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [requestNumber])

  function reload() {
    setLoading(true)
    setLoadError('')
    setRequestNumber((number) => number + 1)
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  async function saveApplication(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    setNotice('')

    try {
      await requestApplications('', { method: 'POST', body: form })
      setForm(emptyForm)
      setNotice('Application added.')
      reload()
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="page-width brand"><span className="brand-mark" aria-hidden="true">IR</span> InterRack</div>
      </header>
      <main className="page-width">
        <div className="intro">
          <h1>Internship tracker</h1>
          <p>Keep track of where you applied and what happened next.</p>
        </div>

        <div className="dashboard">
          <section className="panel form-panel" aria-labelledby="form-title">
            <h2 id="form-title">Add application</h2>
            <form onSubmit={saveApplication}>
              <div className="field">
                <label htmlFor="company">Company</label>
                <input id="company" name="company" placeholder="e.g. Northstar Studio" value={form.company} onChange={updateField} required />
              </div>
              <div className="field">
                <label htmlFor="role">Role</label>
                <input id="role" name="role" placeholder="e.g. Frontend Intern" value={form.role} onChange={updateField} required />
              </div>
              <div className="field">
                <label htmlFor="applicationDate">Application date</label>
                <input id="applicationDate" name="applicationDate" type="date" value={form.applicationDate} onChange={updateField} required />
              </div>
              <div className="field">
                <label htmlFor="status">Status</label>
                <select id="status" name="status" value={form.status} onChange={updateField}>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="notes">Notes <span className="optional">(optional)</span></label>
                <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={updateField} />
              </div>
              {formError && <p className="error" role="alert">{formError}</p>}
              <button className="primary" disabled={saving || loading}>{saving ? 'Saving…' : 'Add application'}</button>
            </form>
          </section>

          <section className="panel list-panel" aria-labelledby="list-title">
            <div className="list-heading">
              <h2 id="list-title">Applications</h2>
              <span className="count">{records.length}</span>
            </div>
            {notice && <p className="notice" role="status">{notice}</p>}
            {loading && <p className="list-state" role="status">Loading applications…</p>}
            {!loading && loadError && (
              <div className="list-state">
                <p className="error" role="alert">{loadError}</p>
                <button type="button" onClick={reload}>Try again</button>
              </div>
            )}
            {!loading && !loadError && records.length === 0 && (
              <div className="list-state"><h3>No applications yet</h3><p>Add an application to start tracking it here.</p></div>
            )}
            {!loading && !loadError && records.length > 0 && (
              <ul className="records">
                {records.map((record) => (
                  <li className="record" key={record._id}>
                    <div className="record-title">
                      <div><h3>{record.role}</h3><p className="company">{record.company}</p></div>
                      <span className={`status ${record.status.toLowerCase()}`}>{record.status}</span>
                    </div>
                    <time dateTime={record.applicationDate.slice(0, 10)}>{dateFormat.format(new Date(record.applicationDate))}</time>
                    {record.notes && <p className="notes">{record.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </>
  )
}
