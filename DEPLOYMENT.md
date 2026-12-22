# Deploying InterRack

Use one Render web service for the React frontend and Express API, MongoDB Atlas for application data, Clerk for Google sign-in, Upstash Redis for rate counters, and Cloudflare Turnstile for account activation challenges. This keeps the existing MERN stack and gives the app one HTTPS origin, so the frontend can keep calling `/api` without cross-origin requests.

The repository currently has a landing page and a single-user tracker. **Do not publish the current tracker API to the internet.** Complete authenticated ownership, request limits, and the staging checks in [plan.md](plan.md) before deploying the public app. The service settings and environment names below describe the target configuration.

## Platforms and costs

Provider limits checked on December 20, 2026. Review each provider’s current terms and usage dashboard before opening sign-ups.

| Service | Recommended starting tier and trade-off |
| --- | --- |
| **Render** | Free Node web service for a small beta. Free services can sleep after 15 minutes idle and share 750 instance hours per workspace each month. Budget for cold starts, and check bandwidth, build, and billing settings. Upgrade the web service first if startup time frustrates users. [Free service limits](https://render.com/docs/free) · [Pricing](https://render.com/pricing) |
| **MongoDB Atlas** | Free cluster in a supported region close to Render. The tier includes roughly 512 MB of storage and has connection and throughput limits. Plan backups explicitly because managed backups on the free tier are limited. [Free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) |
| **Clerk** | Hobby plan with Google sign-in. Clerk publishes a 50,000 monthly retained user limit per application on Hobby. Clerk’s production setup requires a domain you control. Domain registration is a cost to budget for even when the service tiers are free. [Pricing](https://clerk.com/pricing) · [Production setup](https://clerk.com/docs/guides/development/deployment/production) |
| **Upstash Redis** | Free regional instance for shared rate counters. The listed free plan includes 500,000 commands per month. Track commands per API call because one request can update several rate windows. [Redis pricing](https://upstash.com/pricing/redis) |
| **Cloudflare Turnstile** | Free plan for the account-activation challenge. Create a widget restricted to your app hostname and validate its tokens in Express. [Plans](https://developers.cloudflare.com/turnstile/plans/) · [Token validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) |

Keep the beta limited while you learn what consumes quota. At launch, the most likely constraints are Render cold starts, Atlas storage, and Upstash command volume. A public marketing page could later move to static hosting if it needs to load instantly while the API sleeps.

## Accounts and access to prepare

| Account | What you need |
| --- | --- |
| GitHub | Access to the InterRack repository and permission to authorize Render’s GitHub integration for that repository. Use a protected deployment branch and keep staging changes separate. |
| Render | A workspace you own, permission to deploy a web service, control of service environment settings, and access to billing and deploy logs. Record the service’s outbound IP ranges. |
| MongoDB Atlas | A project for each environment and a database user with `readWrite` access only to its application database. Add the documented Render outbound IP ranges to the Atlas IP access list. Keep the URI in Render’s secrets UI. [Render outbound IPs](https://render.com/docs/outbound-ip-addresses) |
| Clerk | A development instance and a production instance, publishable and secret keys for each, and access to the production domain and DNS. Set the app’s exact authorized origin. |
| Google Cloud | An OAuth project with a consent screen and a Web application client. Use the redirect URI provided by Clerk. Set up the application name, support email, domain, privacy link, and any branding verification Google requires before public sign-in. Put the Google client ID and secret into Clerk. [Clerk Google setup](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google) · [Google brand verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification) |
| Upstash | A Redis database for each deployment environment and its REST URL and token. Keep the token in Render. |
| Cloudflare | A Turnstile widget for the app hostname, its site key, and its secret key. Use Cloudflare’s test keys for local development and separate real staging credentials for end-to-end checks. |
| Domain registrar and DNS | A domain you control and permission to add records for Render and Clerk. Set up a support email you can monitor. |

Enable multi-factor authentication on provider accounts where available. Use provider dashboards or a password manager for secrets. Keep real credentials out of Git, chat, screenshots, and shared logs. A committed `.env.example` should contain placeholders only.

## Proposed environment variables

| Name | Where it goes |
| --- | --- |
| `MONGODB_URI` | Render runtime secret. Use the environment’s Atlas URI and application database. |
| `APP_ORIGIN` | Render runtime configuration. Set to the canonical HTTPS origin, for example `https://interrack.example.com`. Use it for origin and authentication checks. |
| `CLERK_SECRET_KEY` | Render runtime secret. Must match the corresponding Clerk instance. |
| `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` | Same publishable key for Express configuration and the Vite build, respectively. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Render runtime only. Treat the token as a secret. |
| `VITE_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Public site key at frontend build time. Secret at Express runtime only. |
| `PORT` | Supplied by Render. The production server must listen on it and bind to `0.0.0.0`. Keep local development loopback-bound. |

Vite exposes `VITE_` variables in the browser. Use the prefix only for public values. Changing either frontend key requires rebuilding the client. The local Vite API proxy remains a development setting. Production Express will serve the built frontend and same-origin API directly.

## Deployment sequence

1. Finish roadmap phases 2 and 3. Add production serving for `client/dist` in Express, with `/`, `/app`, `/history`, `/profile`, and `/settings` returning the frontend and unknown `/api` paths returning API errors. Add a build check that ensures missing or invalid production configuration stops startup. Use a synthetic database and distinct staging Redis, auth, and challenge credentials.
2. In Atlas, create the staging cluster and restricted database user. Choose a supported region near the Render service. Add the Render egress ranges before testing the connection. Set a conservative MongoDB connection pool size and configure usage monitoring.
3. In Render, create a Node web service from the repository root. Pin a supported Node 24 LTS version. Once static serving is implemented, use these settings.

   | Setting | Value |
   | --- | --- |
   | Build command | `npm --prefix client ci --include=dev && npm --prefix server ci --omit=dev && npm --prefix client run build` |
   | Start command | `npm --prefix server start` |
   | Health check path | `/api/health` |

4. Add the runtime secrets and public build variables. Deploy to staging. Check the landing page, deep links to `/app`, API readiness, and sign-in using test accounts. Simulate the failure cases in the launch checklist using only test data.
5. Add the production domain to Render. Configure Clerk production DNS and certificate settings. In Google Cloud, register the Clerk-supplied callback URL and publish the OAuth app when its branding and consent setup is ready. Restrict Turnstile to the production hostname and install the matching site key and server secret. Verify everything against the final HTTPS URL. [Render web services](https://render.com/docs/web-services) · [Clerk production setup](https://clerk.com/docs/guides/development/deployment/production)
6. Switch to an empty production database, redeploy with production credentials, and open a small beta. Review usage and alerts before expanding registration. Share the production URL only after the checks below pass.

## Launch checklist

- [ ] Signed-out API calls fail. Sign-in, sign-out, expired sessions, and cancellation behave correctly. Two distinct test accounts only see and change their own data.
- [ ] Test accounts cannot exceed the record cap with parallel creates. Deleting frees one slot. Oversized and invalid payloads are rejected without creating records.
- [ ] Rate-limit and activation challenges work in staging, including guard failure and a simulated honeypot hit. Legitimate keyboard and autofill use still works.
- [ ] The final URL has HTTPS, correct auth origins, no secrets in static assets, and no private application data in logs or shared caches.
- [ ] Privacy information, account deletion, support contact, and initial free limits are visible. The owner knows how to pause activation if traffic or storage spikes.
- [ ] Usage alerts reach the owner. An encrypted backup can be restored in staging, and deployment rollback is tested without resetting application data.
