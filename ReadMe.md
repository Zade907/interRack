# InterRack

InterRack is a single-user dashboard for tracking internship applications. Save the company, role, application date, status, and optional location, stipend, and notes. Use the dropdown in each row to update its status, or filter the table by Applied, Interview, Offer, Rejected, or Ghosted. Open **Recently deleted** to see applied and deleted dates and restore any of the latest 50 deletions within seven days.

![InterRack dashboard with four fictional internship applications](docs/dashboard.png)

## Run locally

You need Git, Node.js 24 LTS with npm, and a running MongoDB instance. A local MongoDB server or a MongoDB Atlas database works.

On Windows, install Node.js with npm and open a new PowerShell window. Run `node --version` and `npm.cmd --version` before installing project dependencies. [Node.js downloads](https://nodejs.org/en/download)

If PowerShell reports that `npm.cmd` is unrecognized after installing Node.js, reload the saved Windows PATH in your current terminal and check again.

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + $env:Path
node --version
npm.cmd --version
```

From the repository root, install dependencies and create the server’s local environment file. Use `npm` in place of `npm.cmd` on macOS or Linux, and copy `server/.env.example` to `server/.env` with `cp` if the file does not already exist.

```powershell
npm.cmd --prefix client ci
npm.cmd --prefix server ci
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
```

| Setting | Where to set it | Default or example |
| --- | --- | --- |
| `MONGODB_URI` | `server/.env` | Required. The example uses `mongodb://127.0.0.1:27017/interrack`. For Atlas, use your own connection URI. |
| `PORT` | `server/.env` | `3000` |
| `INTER_RACK_API_URL` | `client/.env.local` | `http://127.0.0.1:3000`. Change the target if you change the Express port. |

Start the API and Vite in separate terminals from the repository root.

```powershell
npm.cmd --prefix server run dev
```

```powershell
npm.cmd --prefix client run dev
```

Open the address printed by Vite to view the landing page. Choose **Start tracking** to open the dashboard at `/app`. To check the default API and its MongoDB connection, run `curl.exe http://127.0.0.1:3000/api/health` and look for `{"status":"ok","database":"connected"}`.

Click the avatar to open **Profile** and update your picture or display name. Open **Settings** for appearance and deletion confirmations. These preferences are saved in the current browser. On narrow screens, use the tracker’s **Applications** and **Add application** buttons to switch between the list and form.

## Capture applications from Chrome or Edge

The local InterRack Capture extension drafts applications from selected text or a screenshot of the visible job tab. Screenshot OCR runs in the extension with a bundled English model. Review the extracted company, role, location, stipend, and prep notes, then save the application to the running local API. Location can be a city or a work arrangement such as `Remote` or `Pune (Hybrid)`. InterRack stores the fields and notes in MongoDB. Screenshots and full posting text stay out of the database.

From the repository root, build the extension.

```powershell
npm.cmd --prefix extension ci --ignore-scripts
npm.cmd --prefix extension run build
```

1. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge. Turn on **Developer mode**, choose **Load unpacked**, and select `extension/dist`.
2. Start the tracker and API using the instructions above. Open a job posting, pin or open **InterRack Capture**, and choose **Use selected text** or **Use screenshot**. For selected text, highlight the relevant section before opening the extension. For screenshots, scroll the important text into view first and leave the popup open while it reads the image.
3. Correct or fill in any fields the extension missed, then choose **Save as Applied**. The date defaults to today and is editable. In the dashboard, expand **Notes** on the application to see the skills and requirements.

This build connects to the local API at `127.0.0.1:3000`. The cloud release needs the signed-in extension flow described in the roadmap. Dense screenshots or missing context can leave fields blank, so highlighted text is often easier to verify.

## Architecture

React renders the form and application list. Vite proxies requests under `/api` to Express. On Save, React sends the form as JSON. The Express route checks field types, accepted fields, and calendar dates. Mongoose validates the application fields and writes to MongoDB. The API returns the saved record, and React requests the updated list. Dates are stored at midnight UTC and displayed with their original calendar day.

| Method and path | Result |
| --- | --- |
| `GET /api/health` | `200` when the database responds, or `503` when it is unavailable after startup |
| `GET /api/applications` | `200` with the list, sorted by application date newest first |
| `GET /api/applications/history` | `200` with up to 50 restorable applications, newest deletion first |
| `POST /api/applications` | `201` with the created application |
| `PATCH /api/applications/:id` | `200` with the updated application |
| `DELETE /api/applications/:id` | `204` after moving the application to Recently deleted |
| `POST /api/applications/:id/restore` | `200` with the restored application and its original application date |

Create requests accept `company`, `role`, `applicationDate` in `YYYY-MM-DD` format, `status`, and optional `location`, `stipend`, and `notes`. Location is text with a 120-character limit. Stipend is text so it can include a currency, pay period, or `Unpaid`. A blank location or stipend clears the value. PATCH accepts any nonempty subset of those fields, including a status-only update from the table. Invalid input and malformed IDs return `400`. A valid ID with no matching application returns `404`.

## Verification

Run `npm.cmd --prefix client run lint` and `npm.cmd --prefix client run build` from the repository root. The production bundle can be checked locally with `npm.cmd --prefix client run preview` while the API is running.

| Check | Verified result |
| --- | --- |
| Create and reload | Fields and notes persisted in MongoDB and reappeared in date order after reload. |
| Edit and filter | Role edits and status changes from the row dropdown persisted after reload. The active filter reflected status changes, and a failed update restored the previous selection. |
| Stipend | Stipends could be added, updated, and cleared. Older records without a stipend still displayed and could be edited. |
| Delete and restore | The in-page dialog lets you cancel, delete, or skip future deletion prompts in this browser. Deleted applications can be restored with their original fields and application date. |
| History retention | The 50 newest deletions remain restorable. A MongoDB TTL index removes records after seven days, and the API excludes expired entries even before MongoDB finishes cleanup. |
| Invalid requests | Blank fields, invalid calendar dates, unsupported statuses, malformed JSON, and malformed IDs returned `400`. Missing records returned `404`. Stored records were unchanged. |
| API outage | Stopping Express produced an error with a retry button. Retry and reload succeeded after restart. |
| Keyboard and layout | Keyboard navigation, edit focus, and cancel focus were checked in Edge. The layout fit widths of 1440, 390, and 320 pixels. |

## Code0 activities

These checks used the installed Code0 VS Code extension’s bundled local indexer and the catalog it generated for the dashboard commit `c3da71f`. The app behavior was checked separately in Edge and against the API and MongoDB.

| Activity | How Code0 helped | What I verified |
| --- | --- | --- |
| Trace the API and schema wiring | The dependency catalog linked the Express app to the application router and the router to the Mongoose model. | A POST returned `201`, and the new record appeared in MongoDB and the GET response. |
| Locate create and update input validation | The symbol index located `validateBody` in the application router. | Both methods rejected invalid input. A failed PATCH preserved the existing fields. |
| Trace the React requests | The HTTP call index located the shared `/api/applications` request and its save and delete call sites. | Browser actions called the API successfully, and the dashboard recovered after an API outage. |

## Current scope

InterRack is designed for local, single-user use. It has no accounts, reminders, or hosted instance. A fresh database starts with an empty application list. The screenshot uses fictional applications.

See the [product roadmap](plan.md) and [deployment guide](DEPLOYMENT.md) for the planned cloud release.
