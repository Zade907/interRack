import { extractApplication } from './extract.js'

const selectionButton = document.querySelector('#selection')
const screenshotButton = document.querySelector('#screenshot')
const feedback = document.querySelector('#feedback')
const form = document.querySelector('form')
const fieldset = form.querySelector('fieldset')
const api = 'http://127.0.0.1:3000/api/applications'

function report(message, error = false) {
  feedback.textContent = message
  feedback.toggleAttribute('data-error', error)
}

function setBusy(busy) {
  selectionButton.disabled = busy
  screenshotButton.disabled = busy
  fieldset.disabled = busy
}

async function activeWebTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !/^https?:\/\//i.test(tab.url ?? '')) {
    throw new Error('Open a web page with the job posting, then click InterRack Capture.')
  }
  return tab
}

async function readPage(tab) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => ({
      text: window.getSelection()?.toString().trim().slice(0, 16000) ?? '',
      heading: document.querySelector('h1')?.textContent.trim().slice(0, 240) ?? '',
    }),
  })
  return result
}

async function readScreenshot(tab) {
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' })
  if ((await activeWebTab()).id !== tab.id) throw new Error('The active tab changed. Capture the job page again.')

  const { default: Tesseract } = await import('./ocr/tesseract.esm.min.js')
  const worker = await Tesseract.createWorker('eng', 1, {
    workerPath: chrome.runtime.getURL('ocr/worker.min.js'),
    corePath: chrome.runtime.getURL('ocr/'),
    langPath: chrome.runtime.getURL('ocr/'),
    workerBlobURL: false,
    cacheMethod: 'none',
  })

  try {
    const { data } = await worker.recognize(image)
    return data.text.trim()
  } finally {
    await worker.terminate()
  }
}

async function capture(mode) {
  setBusy(true)
  report(mode === 'screenshot' ? 'Reading screenshot…' : 'Reading selected text…')

  try {
    const tab = await activeWebTab()
    const page = mode === 'selection' ? await readPage(tab) : null
    const text = page ? page.text : await readScreenshot(tab)
    if (!text) {
      throw new Error(mode === 'screenshot'
        ? 'No readable text was found. Zoom in on the job details and try again.'
        : 'Highlight some text on the job page first.')
    }

    const draft = extractApplication(text, { title: tab.title, heading: page?.heading })
    const now = new Date()
    const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    for (const [name, value] of Object.entries({ ...draft, applicationDate: localDate })) {
      form.elements.namedItem(name).value = value
    }
    form.querySelector('details').open = false
    form.hidden = false
    report('Check the draft before saving. Missing details can be filled in here.')
  } catch (error) {
    report(error.message || 'InterRack could not read this tab.', true)
  } finally {
    setBusy(false)
  }
}

selectionButton.addEventListener('click', () => capture('selection'))
screenshotButton.addEventListener('click', () => capture('screenshot'))

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const body = Object.fromEntries(new FormData(form))
  body.company = body.company.trim()
  body.role = body.role.trim()
  if (!body.company || !body.role) {
    report('Enter a company and role before saving.', true)
    return
  }

  setBusy(true)
  report('Saving application…')

  try {
    const response = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, status: 'Applied' }),
      signal: AbortSignal.timeout(10000),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => null)
      report(error?.message || 'InterRack could not save this application.', true)
      return
    }

    form.reset()
    form.hidden = true
    report('Application saved. Open the tracker to see it.')
  } catch {
    report('The local API did not confirm the save. Check the tracker and confirm the server is running before retrying.', true)
  } finally {
    setBusy(false)
  }
})
