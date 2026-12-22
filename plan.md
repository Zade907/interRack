# InterRack product roadmap

## Product goal

InterRack is a no-nonsense internship tracker. The public landing page explains the product. The signed-in tracker gives each user a private place to manage applications, status, stipend, and notes. The initial public release is free within published limits. Revisit paid tiers only after measuring real usage and hosting costs.

The current tracker was built for one local user. Its API currently has no authentication or account isolation. The landing page at `/` is ready for local review, and the tracker lives at `/app`. The cloud release starts with an empty database and does not import local records automatically.

## Phase 1 · Landing page and product baseline

- [x] Add a public-facing landing page with a clear description, a fictional application preview, and a link to the tracker.
- [x] Keep the landing page and tracker at separate URLs. Keep the existing app usable during local development.
- [x] Choose an initial hosting stack and document account setup in [DEPLOYMENT.md](DEPLOYMENT.md).
- [ ] Define the private beta audience and a contact address for feedback, account requests, and security reports.

**Exit check** — The landing page works at desktop and mobile widths. Its call to action opens the local tracker and makes no promises about features that are still planned.

## Phase 2 · Sign-in and private accounts

- [ ] Integrate Clerk’s React and Express SDKs. Start with Google sign-in and sign-out. Revisit email sign-in after the first release or if Google eligibility blocks the beta.
- [ ] Guard `/app` in the client and require a verified session for every applications API request. After sign-in, send the user back to `/app`. Configure the production origin as an authorized party and review CSRF protections for state-changing requests.
- [ ] Store the immutable Clerk user ID as `ownerId` on each application. Derive it from the verified session. Scope active queries, history, and restore operations by `ownerId`. Apply the 50-record deletion history cap per owner and add an index for the owner’s date-sorted list.
- [ ] Keep existing local data in its local database. If someone wants to bring it along, use an explicit import into their verified account in a later phase. Keep deployment databases empty or populated with fictional staging data.
- [ ] Add tests for signed-out access, expired sessions, and isolation across two test accounts. Missing and out-of-account records should both return `404` on individual record operations.

**Exit check** — Two users can sign in and see independent application lists. Each can create, edit, change status, and delete only their own records.

## Phase 3 · Abuse prevention and storage limits

These values are starting settings for the beta. Tune them against real usage and hosting budgets.

| Limit | Initial setting | Expected behavior |
| --- | --- | --- |
| Saved applications | 200 per account | A new create beyond the cap gets `409` with a clear message. Editing and deleting remain available. |
| Creation rate | 10 per minute and 50 per day per account | Over-limit requests return `429` and `Retry-After`. |
| Other API traffic | 120 reads and 30 edits/deletes per minute per account | Use separate read and write budgets. Add a coarse IP limit for unauthenticated traffic and account activation. |
| Request body | 8 KiB of JSON for tracker writes | Oversized requests return `413` before parsing. |
| Fields | Company and role 120 characters each, stipend 100, notes 2,000 | Enforce type and length on the server. Keep the current date and status validation. |

- [ ] Enforce the record cap atomically. In Atlas, reserve a slot by updating the account quota and inserting the application in the same transaction. Decrement on a successful deletion in the same transaction. Verify parallel creates and retries at the limit.
- [ ] Use Upstash Redis for shared rate counters. Place guards before expensive work, key authenticated limits by verified user ID, expire keys, and derive the client IP only through the documented and tested proxy configuration. Apply a bounded coarse limit before expensive verification. Return a temporary `503` for creates or onboarding if the shared guard is unavailable.
- [ ] Keep applications text-only. Reject unknown fields and unexpected content types. Avoid attachments, arbitrary metadata, and server-side fetching of submitted URLs in the initial release. Keep lists bounded and add pagination before raising the per-account cap.
- [ ] Add a hidden honeypot field to the custom account-activation form. Exclude it from keyboard navigation and the accessibility tree, avoid names targeted by autofill, and discard its value. Treat a hit as a risk signal and request extra verification. Avoid permanent account decisions based on one signal.
- [ ] Use Turnstile on activation for the beta and on suspicious creation bursts if needed. Verify each token server-side, check the expected hostname and action, and handle failure without consuming a saved-record slot. Clerk handles the Google sign-in flow. The app controls whether a verified account may activate tracker access.
- [ ] Log request IDs, result categories, and aggregated limit events. Keep credentials, session tokens, application text, and honeypot values out of logs. Define a short retention window and review suspicious spikes for false positives.

**Exit check** — Parallel requests stay within quota, invalid or oversized writes create no records, and account access remains isolated. A honeypot hit leads to the challenge path, and ordinary keyboard and autofill use still works. Review the checks against the [OWASP API Security Top 10](https://owasp.org/API-Security/).

## Phase 4 · Staging, security checks, and free beta

- [ ] Serve the Vite build and Express API from one HTTPS origin on Render. Use a separate Atlas database and separate development credentials for staging. Configure the correct `PORT`, host binding, static fallback routes, health checks, and trusted proxy settings.
- [ ] Check authentication, authorization, quotas, rate limits, challenge failures, and recovery after synthetic provider failures in staging. Test sanitized error responses, unintended CORS, secret exposure, and dependency advisories. Keep API responses with user data out of shared caches.
- [ ] Publish a short privacy notice, data retention policy, and an account deletion path. Verify user data removal, create encrypted backups as appropriate, and test a restore in staging. Link the privacy notice and contact path from the public site.
- [ ] Add uptime and usage monitoring. Start with alerts around 70% and 85% of provider storage or usage caps. Prepare a switch to pause new account activation and a documented rollback procedure that preserves existing user data.
- [ ] Release to a small beta before opening sign-ups broadly. Keep the free tier and limits visible. Hold expansion until the security checks, restore test, and cost review pass.

**Exit check** — Two staged user accounts pass end-to-end checks, alerts reach the owner, and the deployed service has a verified rollback and backup recovery path. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Phase 5 · Improve the tracker and review costs

- [x] Build a local Chrome and Edge extension that turns selected job text or a visible-tab screenshot into an editable application draft. Run English OCR in the browser and add detected skills and requirements to collapsible notes.
- [x] Add Recently deleted with restore, applied and deleted timestamps, and retention of up to 50 records for seven days.
- [ ] Connect the extension to the authenticated cloud API after the security checks. Use the signed-in account for ownership, apply the same quotas as the dashboard, and review extension permissions and store privacy disclosures before distribution. Keep screenshots in browser memory and send only the reviewed fields and notes.
- [ ] Start with search by company or role and a sortable application list. Add optional follow-up dates next if beta users need reminders.
- [ ] Consider exporting a user’s own applications. Keep it bounded by the account quota and protect CSV exports against spreadsheet formula interpretation.
- [ ] Review sign-ups, usage, feedback, cold starts, and storage growth weekly during beta. Upgrade the bottleneck or pause expansion if capacity stays high. Consider higher limits or paid features only after checking actual costs and demand.
