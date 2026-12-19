import express from 'express';
import { checkDatabase } from './db.js';
import { applications } from './routes/applications.js';

export const app = express();

app.use(express.json());
app.use('/api/applications', applications);

app.get('/api/health', async (_request, response) => {
  try {
    await checkDatabase();
    response.json({ status: 'ok', database: 'connected' });
  } catch {
    response.status(503).json({ status: 'unavailable', database: 'unreachable' });
  }
});

app.use((_request, response) => {
  response.status(404).json({ message: 'Endpoint not found.' });
});

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return response.status(400).json({ message: 'Send a valid JSON request body.' });
  }

  if (error.type === 'entity.too.large') {
    return response.status(413).json({ message: 'The request body is too large.' });
  }

  if (error.name === 'ValidationError') {
    return response.status(400).json({ message: Object.values(error.errors)[0].message });
  }

  console.error(error);
  response.status(500).json({ message: 'Something went wrong while contacting the database.' });
});
