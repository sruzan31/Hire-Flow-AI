import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let isConnected = false;
let mongodInstance: MongoMemoryServer | null = null;

export async function connectDB(): Promise<void> {
  if (isConnected) {
    return;
  }

  // 1. First attempt to connect to specified MONGODB_URI
  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: env.NODE_ENV === 'production' ? 10000 : 2000,
      maxPoolSize: 20, // Maintain up to 20 socket connections for high concurrency
      minPoolSize: 2,
      socketTimeoutMS: 45000,
    });
    isConnected = true;
    console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return;
  } catch (initialErr) {
    // If we're in production, abort on database connection error
    if (env.NODE_ENV === 'production') {
      console.error(`❌ Production MongoDB connection failed: ${(initialErr as Error).message}`);
      process.exit(1);
    }

    console.warn(`⚠️ Primary MongoDB unavailable at ${env.MONGODB_URI}.`);
    console.log(`🚀 Starting in-memory MongoDB instance for development & testing...`);
  }

  // 2. In dev/test, fallback to in-memory MongoDB automatically
  try {
    mongodInstance = await MongoMemoryServer.create();
    const uri = mongodInstance.getUri();
    const conn = await mongoose.connect(uri);
    isConnected = true;
    console.log(`✅ In-Memory MongoDB Running & Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (memoryErr) {
    console.error(`❌ Failed to start in-memory MongoDB: ${(memoryErr as Error).message}`);
    throw memoryErr;
  }

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('⚠️ MongoDB connection lost');
  });

  mongoose.connection.on('reconnected', () => {
    isConnected = true;
    console.log('✅ MongoDB Reconnected');
  });
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
  if (mongodInstance) {
    await mongodInstance.stop();
    mongodInstance = null;
  }
}
