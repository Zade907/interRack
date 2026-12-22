export const applicationDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export async function requestApplications(path = '', options = {}) {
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
