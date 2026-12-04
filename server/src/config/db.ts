import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async (): Promise<void> => {
  const isLocalUri =
    env.MONGODB_URI.includes('127.0.0.1') || env.MONGODB_URI.includes('localhost');

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: isLocalUri ? 2000 : 10000,
    });
    console.log(`✅ MongoDB connected successfully to ${mongoose.connection.host}`);
  } catch (error) {
    if (env.NODE_ENV === 'development') {
      console.warn('⚠️ Local MongoDB not found on port 27017. Starting MongoMemoryServer for dev...');
      try {
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const memoryServer = await MongoMemoryServer.create({
          instance: { launchTimeout: 30000 },
        });
        const memUri = memoryServer.getUri();
        await mongoose.connect(memUri);
        console.log(`✅ Connected to in-memory MongoDB for local dev: ${memUri}`);
        return;
      } catch (memErr) {
        console.error('❌ Failed to start MongoMemoryServer fallback:', memErr);
      }
    }
    console.error('❌ MongoDB connection error:', error);
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    console.log('MongoDB disconnected successfully');
  } catch (error) {
    console.error('Error disconnecting MongoDB:', error);
  }
};
