# InterRack

InterRack is a MERN application for tracking internship applications and their status. Phase 1 provides a React starter and an Express API with a MongoDB health check.

## Run locally

Use Node.js 24 LTS and npm. Start a local MongoDB instance or create a MongoDB Atlas database.

From the project root:

```powershell
npm.cmd --prefix client ci
npm.cmd --prefix server ci
if (-not (Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
```

The example URI points to a local MongoDB instance. For Atlas, replace `MONGODB_URI` in `server/.env` with your Atlas connection string. The API reads `server/.env` when started with the server commands below.

Run these in separate terminals:

```powershell
npm.cmd --prefix server run dev
npm.cmd --prefix client run dev
```

Open the Vite URL printed in the client terminal. Open `http://127.0.0.1:3000/api/health` to confirm the API can ping MongoDB.

The local `plan.md` tracks milestones and Code0 activities.