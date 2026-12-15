import mongoose from "mongoose";
import { env } from "./env.js";

let dbMode = "disconnected";

export async function connectDatabase(uri = env.mongoUri) {
  if (mongoose.connection.readyState === 1) {
    dbMode = "mongodb";
    return { mode: dbMode, uri };
  }
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbMode = "mongodb";
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    return { mode: dbMode, uri };
  } catch (err) {
    console.error(`[DB] MongoDB connection failed (${err.message}).`);
    throw err;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    dbMode = "disconnected";
  }
}

export function getDatabaseStatus() {
  const connected = mongoose.connection.readyState === 1;
  return {
    connected,
    mode: connected ? "mongodb" : dbMode,
    readyState: mongoose.connection.readyState,
    dbName: mongoose.connection?.name || "hwy_roadside_assistance",
  };
}
