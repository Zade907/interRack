import express from 'express';
import { checkDatabase } from './db.js';

export const app = express();

app.use(express.json());

app.get('/api/health', async (_request, response) => {
  try {
    await checkDatabase();
    response.json({ status: 'ok', database: 'connected' });
  } catch {
    response.status(503).json({ status: 'unavailable', database: 'unreachable' });
  }
});