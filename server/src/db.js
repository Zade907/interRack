import mongoose from 'mongoose';

export async function connectToDatabase(uri) {
  if (!uri?.trim()) {
    throw new Error('Set MONGODB_URI in server/.env before starting the API.');
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  } catch {
    throw new Error('MongoDB connection failed. Check MONGODB_URI and whether MongoDB is reachable.');
  }
}

export async function checkDatabase() {
  await mongoose.connection.db.command({ ping: 1 });
}