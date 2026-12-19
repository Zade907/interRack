import { app } from './app.js';
import { connectToDatabase } from './db.js';

const port = Number(process.env.PORT ?? 3000);

try {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a whole number between 1 and 65535.');
  }

  await connectToDatabase(process.env.MONGODB_URI);
  await new Promise((resolve, reject) => {
    app.listen(port, '127.0.0.1', (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  console.log('API listening at http://127.0.0.1:' + port);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}