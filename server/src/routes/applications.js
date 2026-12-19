import { Router } from 'express';
import { Application } from '../models/application.js';

export const applications = Router();

const fields = new Set(['company', 'role', 'applicationDate', 'status', 'stipend', 'notes']);

function validateBody(request, response, next) {
  const body = request.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length) {
    return response.status(400).json({ message: 'Send an object with application fields.' });
  }

  for (const [field, value] of Object.entries(body)) {
    if (!fields.has(field)) {
      return response.status(400).json({ message: 'The request contains an unknown application field.' });
    }
    if (typeof value !== 'string') {
      return response.status(400).json({ message: `${field} must be a string.` });
    }
  }

  if (Object.hasOwn(body, 'applicationDate')) {
    const value = body.applicationDate;
    const date = new Date(`${value}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value) {
      return response.status(400).json({ message: 'Enter a valid application date in YYYY-MM-DD format.' });
    }
  }

  next();
}

applications.get('/', async (_request, response) => {
  const records = await Application.find().sort({ applicationDate: -1, _id: -1 }).lean();
  response.json(records);
});

applications.post('/', validateBody, async (request, response) => {
  const record = await Application.create(request.body);
  response.status(201).json(record);
});

applications.param('id', (_request, response, next, id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return response.status(400).json({ message: 'Enter a valid application ID.' });
  }

  next();
});

applications.patch('/:id', validateBody, async (request, response) => {
  const record = await Application.findByIdAndUpdate(
    request.params.id,
    { $set: request.body },
    { returnDocument: 'after', runValidators: true },
  ).lean();

  if (!record) return response.status(404).json({ message: 'Application not found.' });

  response.json(record);
});

applications.delete('/:id', async (request, response) => {
  const { deletedCount } = await Application.deleteOne({ _id: request.params.id });
  if (!deletedCount) return response.status(404).json({ message: 'Application not found.' });

  response.status(204).end();
});
