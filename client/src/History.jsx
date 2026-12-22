import { useEffect, useRef, useState } from 'react'
import { applicationDateFormat, requestApplications } from './applications.js'
import TrackerHeader from './TrackerHeader.jsx'

const deletionFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export default function History() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [restoringId, setRestoringId] = useState(null)
  const [restoreError, setRestoreError] = useState('')
  const [notice, setNotice] = useState('')
  const trackerLink = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    requestApplications('/history', { signal: controller.signal })
      .then(setRecords)
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [attempt])

  function retry() {
    setLoading(true)
    setLoadError('')
    setAttempt((previous) => previous + 1)
  }

  async function restore(record) {
    if (restoringId) return
    setRestoringId(record._id)
    setRestoreError('')
    setNotice('')

    try {
      await requestApplications(`/${record._id}/restore`, { method: 'POST' })
      setRecords((previous) => previous.filter((item) => item._id !== record._id))
      setNotice(`${record.role} at ${record.company} was restored.`)
      trackerLink.current.focus()
    } catch (error) {
      setRestoreError(error.message)
    } finally {
      setRestoringId(null)
    }
  }

  return (
    <main className="page-width history-page">
      <TrackerHeader title="Recently deleted" />
      <div className="history-heading">
        <p>The latest 50 deletions are kept for up to 7 days.</p>
        <a ref={trackerLink} href="/app">Back to tracker</a>
      </div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {restoreError && <p className="action-error error" role="alert">{restoreError}</p>}
      {loading && <p className="list-state" role="status">Loading recently deleted applications…</p>}
      {!loading && loadError && (
        <div className="list-state">
          <p className="error" role="alert">{loadError}</p>
          <button type="button" onClick={retry}>Try again</button>
        </div>
      )}
      {!loading && !loadError && records.length === 0 && <p className="list-state">No recently deleted applications.</p>}
      {!loading && !loadError && records.length > 0 && (
        <table className="records" role="table" aria-label="Recently deleted applications">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">Company / Role</th>
              <th role="columnheader" scope="col">Applied on</th>
              <th role="columnheader" scope="col">Deleted on</th>
              <th role="columnheader" scope="col">Actions</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {records.map((record) => (
              <tr role="row" key={record._id}>
                <td role="cell" className="application-cell">
                  <strong>{record.company}</strong>
                  <p className="role">{record.role}</p>
                </td>
                <td role="cell" className="date-cell">
                  <span className="mobile-label" aria-hidden="true">Applied on</span>
                  <time dateTime={record.applicationDate.slice(0, 10)}>{applicationDateFormat.format(new Date(record.applicationDate))}</time>
                </td>
                <td role="cell">
                  <span className="mobile-label" aria-hidden="true">Deleted on</span>
                  <time dateTime={record.deletedAt}>{deletionFormat.format(new Date(record.deletedAt))}</time>
                </td>
                <td role="cell" className="actions-cell">
                  <button type="button" disabled={Boolean(restoringId)} aria-label={`Restore ${record.role} at ${record.company}`} onClick={() => restore(record)}>
                    {restoringId === record._id ? 'Restoring…' : 'Restore'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
