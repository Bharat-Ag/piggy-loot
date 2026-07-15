import mongoose from "mongoose";

/**
 * Opens the single Mongoose connection used by the whole app. Called once
 * from `server.js` before the HTTP server starts listening, so no request
 * can come in before the database is ready.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Failed to connect to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
