import { useEffect, useRef, useState } from 'react'

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected']
const emptyForm = { company: '', role: '', applicationDate: '', status: 'Applied', notes: '' }
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

async function requestApplications(path = '', options = {}) {
  const { body, ...requestOptions } = options
  const response = await fetch(`/api/applications${path}`, {
    ...requestOptions,
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch((error) => {
    if (requestOptions.signal?.aborted) throw error
    throw new Error('The API is unavailable. Check that the server is running and try again.')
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
  const [actionError, setActionError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState('')
  const [notice, setNotice] = useState('')
  const companyInput = useRef(null)
  const filterInput = useRef(null)
  const editTrigger = useRef(null)
  const visibleRecords = filter ? records.filter((record) => record.status === filter) : records
  const busy = loading || saving || Boolean(deletingId)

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

  function startEditing(record, event) {
    editTrigger.current = event.currentTarget
    setEditingId(record._id)
    setForm({
      company: record.company,
      role: record.role,
      applicationDate: record.applicationDate.slice(0, 10),
      status: record.status,
      notes: record.notes ?? '',
    })
    setFormError('')
    setActionError('')
    setNotice('')
    companyInput.current.focus()
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
  }

  function cancelEditing() {
    resetForm()
    if (editTrigger.current?.isConnected) editTrigger.current.focus()
    else filterInput.current.focus()
  }

  async function saveApplication(event) {
    event.preventDefault()
    if (busy) return
    setSaving(true)
    setFormError('')
    setActionError('')
    setNotice('')

    try {
      const path = editingId ? `/${editingId}` : ''
      await requestApplications(path, { method: editingId ? 'PATCH' : 'POST', body: form })
      resetForm()
      setNotice(editingId ? 'Application updated.' : 'Application added.')
      companyInput.current.focus()
      reload()
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteApplication(record) {
    if (busy || !window.confirm(`Delete the ${record.role} application at ${record.company}?`)) return

    setDeletingId(record._id)
    setActionError('')
    setNotice('')

    try {
      await requestApplications(`/${record._id}`, { method: 'DELETE' })
      if (editingId === record._id) resetForm()
      setNotice('Application deleted.')
      filterInput.current.focus()
      reload()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setDeletingId(null)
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
            <h2 id="form-title">{editingId ? 'Edit application' : 'Add application'}</h2>
            <form onSubmit={saveApplication}>
              <div className="field">
                <label htmlFor="company">Company</label>
                <input ref={companyInput} id="company" name="company" placeholder="e.g. Northstar Studio" value={form.company} onChange={updateField} readOnly={saving} required />
              </div>
              <div className="field">
                <label htmlFor="role">Role</label>
                <input id="role" name="role" placeholder="e.g. Frontend Intern" value={form.role} onChange={updateField} readOnly={saving} required />
              </div>
              <div className="field">
                <label htmlFor="applicationDate">Application date</label>
                <input id="applicationDate" name="applicationDate" type="date" value={form.applicationDate} onChange={updateField} readOnly={saving} required />
              </div>
              <div className="field">
                <label htmlFor="status">Status</label>
                <select id="status" name="status" value={form.status} onChange={updateField} disabled={saving}>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="notes">Notes <span className="optional">(optional)</span></label>
                <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={updateField} readOnly={saving} />
              </div>
              {formError && <p className="error" role="alert">{formError}</p>}
              <div className="form-actions">
                <button className="primary" disabled={busy}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add application'}</button>
                {editingId && <button type="button" onClick={cancelEditing} disabled={saving}>Cancel</button>}
              </div>
            </form>
          </section>

          <section className="panel list-panel" aria-labelledby="list-title">
            <div className="list-heading">
              <div className="list-title">
                <h2 id="list-title">Applications</h2>
                {!loading && !loadError && <span className="count" aria-label={`${visibleRecords.length} shown`}>{visibleRecords.length}</span>}
              </div>
              <div className="filter">
                <label htmlFor="filter">Filter by status</label>
                <select ref={filterInput} id="filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="">All statuses</option>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            </div>
            {notice && <p className="notice" role="status">{notice}</p>}
            {actionError && <p className="action-error error" role="alert">{actionError}</p>}
            {loading && <p className="list-state" role="status">Loading applications…</p>}
            {!loading && loadError && (
              <div className="list-state">
                <p className="error" role="alert">{loadError}</p>
                <button type="button" onClick={reload}>Try again</button>
              </div>
            )}
            {!loading && !loadError && visibleRecords.length === 0 && (
              <div className="list-state">
                <h3>{filter ? 'No matching applications' : 'No applications yet'}</h3>
                {filter ? <button type="button" onClick={() => { setFilter(''); filterInput.current.focus() }}>Show all statuses</button>
                  : <p>Add an application to start tracking it here.</p>}
              </div>
            )}
            {!loading && !loadError && visibleRecords.length > 0 && (
              <ul className="records">
                {visibleRecords.map((record) => (
                  <li className="record" key={record._id}>
                    <div className="record-title">
                      <div><h3>{record.role}</h3><p className="company">{record.company}</p></div>
                      <span className={`status ${record.status.toLowerCase()}`}>{record.status}</span>
                    </div>
                    <time dateTime={record.applicationDate.slice(0, 10)}>{dateFormat.format(new Date(record.applicationDate))}</time>
                    {record.notes && <p className="notes">{record.notes}</p>}
                    <div className="record-actions">
                      <button type="button" disabled={busy} aria-label={`Edit ${record.role} at ${record.company}`} onClick={(event) => startEditing(record, event)}>Edit</button>
                      <button type="button" className="delete" disabled={busy} aria-label={`Delete ${record.role} at ${record.company}`} onClick={() => deleteApplication(record)}>
                        {deletingId === record._id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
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
