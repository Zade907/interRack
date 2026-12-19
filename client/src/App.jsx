import { useEffect, useRef, useState } from 'react'

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected', 'Ghosted']
const emptyForm = { company: '', role: '', applicationDate: '', status: 'Applied', stipend: '', notes: '' }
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
  const [statusUpdate, setStatusUpdate] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState('')
  const [notice, setNotice] = useState('')
  const companyInput = useRef(null)
  const filterInput = useRef(null)
  const editTrigger = useRef(null)
  const visibleRecords = filter ? records.filter((record) => record.status === filter) : records
  const busy = loading || saving || Boolean(deletingId || statusUpdate)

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
      stipend: record.stipend ?? '',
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

  async function updateStatus(record, event) {
    const select = event.currentTarget
    const status = select.value
    if (busy || status === record.status) return

    setStatusUpdate({ id: record._id, status })
    setActionError('')
    setNotice('')

    try {
      const updated = await requestApplications(`/${record._id}`, { method: 'PATCH', body: { status } })
      if (filterInput.current.value && filterInput.current.value !== updated.status && document.activeElement === select) {
        filterInput.current.focus()
      }
      setRecords((previous) => previous.map((item) => item._id === updated._id ? updated : item))
      if (editingId === updated._id) setForm((previous) => ({ ...previous, status: updated.status }))
      setNotice('Status updated.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setStatusUpdate(null)
    }
  }

  return (
    <main className="page-width">
      <h1><a className="tracker-home" href="/">InterRack</a></h1>

      <div className="dashboard">
        <section className="form-panel" aria-labelledby="form-title">
          <h2 id="form-title">{editingId ? 'Edit application' : 'Add application'}</h2>
          <form onSubmit={saveApplication}>
            <div className="field">
              <label htmlFor="company">Company</label>
              <input ref={companyInput} id="company" name="company" value={form.company} onChange={updateField} readOnly={saving} required />
            </div>
            <div className="field">
              <label htmlFor="role">Role</label>
              <input id="role" name="role" value={form.role} onChange={updateField} readOnly={saving} required />
            </div>
            <div className="field">
              <label htmlFor="applicationDate">Application date</label>
              <input id="applicationDate" name="applicationDate" type="date" value={form.applicationDate} onChange={updateField} readOnly={saving} required />
            </div>
            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" value={form.status} onChange={updateField} disabled={busy}>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="stipend">Stipend <span className="optional">(optional)</span></label>
              <input id="stipend" name="stipend" placeholder="e.g. ₹20,000/month" value={form.stipend} onChange={updateField} readOnly={saving} />
            </div>
            <div className="field">
              <label htmlFor="notes">Notes <span className="optional">(optional)</span></label>
              <textarea id="notes" name="notes" rows="3" value={form.notes} onChange={updateField} readOnly={saving} />
            </div>
            {formError && <p className="error" role="alert">{formError}</p>}
            <div className="form-actions">
              <button className="primary" disabled={busy}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add application'}</button>
              {editingId && <button type="button" onClick={cancelEditing} disabled={busy}>Cancel</button>}
            </div>
          </form>
        </section>

        <section className="list-panel" aria-labelledby="list-title">
          <div className="list-heading">
            <h2 id="list-title">Applications</h2>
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
              {filter && <button type="button" onClick={() => { setFilter(''); filterInput.current.focus() }}>Show all statuses</button>}
            </div>
          )}
          {!loading && !loadError && visibleRecords.length > 0 && (
            <table className="records" role="table" aria-labelledby="list-title">
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col">Company / Role</th>
                  <th role="columnheader" scope="col">Applied on</th>
                  <th role="columnheader" scope="col">Stipend</th>
                  <th role="columnheader" scope="col">Status</th>
                  <th role="columnheader" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {visibleRecords.map((record) => (
                  <tr role="row" key={record._id}>
                    <td role="cell" className="application-cell">
                      <strong>{record.company}</strong>
                      <p className="role">{record.role}</p>
                      {record.notes && (
                        <details className="application-notes">
                          <summary>Notes</summary>
                          <p className="notes">{record.notes}</p>
                        </details>
                      )}
                    </td>
                    <td role="cell" className="date-cell">
                      <span className="mobile-label" aria-hidden="true">Applied on</span>
                      <time dateTime={record.applicationDate.slice(0, 10)}>{dateFormat.format(new Date(record.applicationDate))}</time>
                    </td>
                    <td role="cell" className="stipend-cell">
                      <span className="mobile-label" aria-hidden="true">Stipend</span>
                      {record.stipend || <span className="unspecified" aria-label="Not specified">—</span>}
                    </td>
                    <td role="cell" className="status-cell">
                      <span className="mobile-label" aria-hidden="true">Status</span>
                      <select
                        aria-label={`Status for ${record.role} at ${record.company}`}
                        aria-disabled={busy}
                        value={statusUpdate?.id === record._id ? statusUpdate.status : record.status}
                        onChange={(event) => updateStatus(record, event)}
                      >
                        {statuses.map((status) => <option key={status}>{status}</option>)}
                      </select>
                    </td>
                    <td role="cell" className="actions-cell">
                      <div className="record-actions">
                        <button type="button" disabled={busy} aria-label={`Edit ${record.role} at ${record.company}`} onClick={(event) => startEditing(record, event)}>Edit</button>
                        <button type="button" className="delete" disabled={busy} aria-label={`Delete ${record.role} at ${record.company}`} onClick={() => deleteApplication(record)}>
                          {deletingId === record._id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  )
}
